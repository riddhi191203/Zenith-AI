import fs from "node:fs";
import { createHash } from "node:crypto";
import sql from "../configs/db.js";
import { generate } from "../services/ai/aiService.js";
import { extract } from "../services/documents/extract.js";
import { analysisMessages, answerMessages, combineMessages, compareMessages, parseReply, sourcesOf, strings, withRefs } from "../services/documents/prompts.js";
import { findPassages } from "../services/documents/search.js";
import { recordUsage } from "../services/usage.js";
import { HttpError } from "../utils/http.js";
import { parse, schemas } from "../utils/validate.js";

const MAX_DOCUMENTS = 20;
// What fits in one request on the free model.
const PART_CHARS = 14_000;
const MAX_ITEMS = 30;
const KINDS = { "application/pdf": "pdf", "application/docx": "docx", "text/plain": "txt" };

// Consecutive passages, grouped into requests.
const partsOf = (chunks) => {
  const parts = [[]];
  let size = 0;
  for (const chunk of chunks) {
    if (size + chunk.text.length > PART_CHARS && parts.at(-1).length) {
      parts.push([]);
      size = 0;
    }
    parts.at(-1).push(chunk);
    size += chunk.text.length;
  }
  return parts;
};

const chunksOf = (id) => sql`SELECT ref, text FROM document_chunks WHERE document_id = ${id} ORDER BY position`;

const own = async (id, userId) => {
  const [document] = await sql`
    SELECT id, name, kind, pages, chars, notes, analysis, created_at FROM documents WHERE id = ${id} AND user_id = ${userId}
  `;
  if (!document) throw new HttpError(404, "Document not found");
  return document;
};

// One request per part, plus one to join the summaries when there are several.
const progress = (document, parts) => ({
  total: parts > 1 ? parts + 1 : 1,
  done: document.analysis ? (parts > 1 ? parts + 1 : 1) : document.notes.length,
});

const unique = (items) => [...new Map(items.map((item) => [item.text.toLowerCase(), item])).values()].slice(0, MAX_ITEMS);

export const uploadDocument = async (req, res) => {
  const file = req.file;
  try {
    if (!file) throw new HttpError(400, "No file uploaded");
    const buffer = await fs.promises.readFile(file.path);
    const hash = createHash("sha256").update(buffer).digest("hex");

    // The same file again opens the one already there.
    const [existing] = await sql`SELECT id FROM documents WHERE user_id = ${req.userId} AND hash = ${hash}`;
    if (existing) return res.json({ success: true, id: existing.id, message: "You already uploaded this file." });

    const [{ count }] = await sql`SELECT COUNT(*) AS count FROM documents WHERE user_id = ${req.userId}`;
    if (Number(count) >= MAX_DOCUMENTS) throw new HttpError(409, `You can keep ${MAX_DOCUMENTS} documents. Delete one first.`);

    const kind = KINDS[file.mimetype];
    const { pages, chars, chunks } = await extract(kind, buffer);
    const name = file.originalname.replace(/[\u0000-\u001f]/g, "").slice(0, 200) || "Document";

    // One statement, so a failure can't leave a document without its text.
    const [document] = await sql`
      WITH made AS (
        INSERT INTO documents (user_id, name, kind, pages, chars, hash)
        VALUES (${req.userId}, ${name}, ${kind}, ${pages}, ${chars}, ${hash})
        ON CONFLICT (user_id, hash) DO NOTHING
        RETURNING id
      ), text AS (
        INSERT INTO document_chunks (document_id, position, ref, text)
        SELECT made.id, item.position, item.value->>'ref', item.value->>'text'
        FROM made, jsonb_array_elements(${JSON.stringify(chunks)}::jsonb) WITH ORDINALITY AS item(value, position)
      )
      SELECT id FROM made
    `;
    // Nothing made means the same file arrived twice at once, and the other request saved it.
    const [saved] = document ? [document] : await sql`SELECT id FROM documents WHERE user_id = ${req.userId} AND hash = ${hash}`;
    res.json({ success: true, id: saved.id, message: "Uploaded" });
  } finally {
    if (file) await fs.promises.unlink(file.path).catch(() => {});
  }
};

export const listDocuments = async (req, res) => {
  const { q } = parse(schemas.documentSearch, req.query);
  // Searched text is matched literally, not as a pattern.
  const like = q ? `%${q.replace(/[\\%_]/g, "\\$&")}%` : null;
  const documents = await sql`
    SELECT id, name, kind, pages, chars, analysis IS NOT NULL AS analysed, created_at FROM documents d
    WHERE user_id = ${req.userId}
      AND (${like}::text IS NULL OR name ILIKE ${like}
        OR EXISTS (SELECT 1 FROM document_chunks c WHERE c.document_id = d.id AND c.text ILIKE ${like}))
    ORDER BY created_at DESC, id DESC
  `;
  res.json({ success: true, documents });
};

export const getDocument = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  const { notes, ...document } = await own(id, req.userId);
  const parts = partsOf(await chunksOf(id)).length;
  const answers = await sql`
    SELECT a.id, a.question, a.answer, a.created_at, o.name AS other FROM document_answers a
    LEFT JOIN documents o ON o.id = a.other_id
    WHERE a.document_id = ${id} AND a.user_id = ${req.userId} ORDER BY a.created_at DESC, a.id DESC LIMIT 50
  `;
  res.json({ success: true, document, progress: progress({ ...document, notes }, parts), answers });
};

export const deleteDocument = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  const [gone] = await sql`DELETE FROM documents WHERE id = ${id} AND user_id = ${req.userId} RETURNING id`;
  if (!gone) throw new HttpError(404, "Document not found");
  res.json({ success: true, message: "Document deleted" });
};

// Does the next piece of the analysis, so a long document never needs one long request.
export const analyseDocument = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  const document = await own(id, req.userId);
  const parts = partsOf(await chunksOf(id));

  if (!document.analysis) {
    const done = document.notes.length;
    const ask = async (messages) => parseReply(await generate({ userId: req.userId, task: "document", messages }));
    let { notes } = document;
    let summary;

    if (done < parts.length) {
      const reply = await ask(analysisMessages(parts[done]));
      const note = {
        summary: typeof reply.summary === "string" ? reply.summary.trim() : "",
        keyPoints: withRefs(reply.keyPoints, parts[done]),
        actions: withRefs(reply.actions, parts[done]),
      };
      if (!note.summary) throw new HttpError(502, "No summary came back. Try again.");
      notes = [...notes, note];
      if (parts.length === 1) summary = note.summary;
    } else {
      const reply = await ask(combineMessages(notes.map((note) => note.summary)));
      summary = typeof reply.summary === "string" ? reply.summary.trim() : "";
      if (!summary) throw new HttpError(502, "No summary came back. Try again.");
    }

    const analysis = summary
      ? { summary, keyPoints: unique(notes.flatMap((note) => note.keyPoints)), actions: unique(notes.flatMap((note) => note.actions)) }
      : null;
    // Only if nothing else moved it on meanwhile.
    await sql`
      UPDATE documents SET notes = ${JSON.stringify(notes)}::jsonb, analysis = ${analysis && JSON.stringify(analysis)}::jsonb
      WHERE id = ${id} AND user_id = ${req.userId} AND jsonb_array_length(notes) = ${done} AND analysis IS NULL
    `;
    if (analysis) await recordUsage(req.userId, "document");
  }

  const fresh = await own(id, req.userId);
  res.json({ success: true, analysis: fresh.analysis, progress: progress(fresh, parts.length) });
};

const store = async (userId, documentId, otherId, question, answer) => {
  const [row] = await sql`
    INSERT INTO document_answers (user_id, document_id, other_id, question, answer)
    VALUES (${userId}, ${documentId}, ${otherId}, ${question}, ${JSON.stringify(answer)}::jsonb)
    RETURNING id, question, answer, created_at
  `;
  return row;
};

export const askDocument = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  const { question } = parse(schemas.question, req.body);
  const document = await own(id, req.userId);

  // A short document is read whole; a long one is searched.
  const chunks = document.chars <= PART_CHARS ? await chunksOf(id) : await findPassages(id, question);

  let answer = { found: false, answer: "", sources: [] };
  if (chunks.length) {
    const reply = parseReply(await generate({ userId: req.userId, task: "documentAnswer", messages: answerMessages(chunks, question) }));
    if (typeof reply.found !== "boolean") throw new HttpError(502, "No answer came back. Try again.");
    const text = typeof reply.answer === "string" ? reply.answer.trim() : "";
    if (reply.found && text) answer = { found: true, answer: text, sources: sourcesOf(reply, chunks) };
    await recordUsage(req.userId, "document");
  }
  res.json({ success: true, entry: await store(req.userId, id, null, question, answer) });
};

export const compareDocuments = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  const { otherId } = parse(schemas.compare, req.body);
  if (otherId === id) throw new HttpError(400, "Choose a different document.");
  const first = await own(id, req.userId);
  const second = await own(otherId, req.userId);

  // Whole texts when both fit in one request, otherwise what the analysis found.
  const whole = first.chars + second.chars <= PART_CHARS;
  if (!whole && (!first.analysis || !second.analysis)) {
    throw new HttpError(409, "These are long documents. Analyse both before comparing them.");
  }
  const textOf = async (document) =>
    whole
      ? (await chunksOf(document.id)).map((chunk) => chunk.text).join("\n\n")
      : [document.analysis.summary, ...[...document.analysis.keyPoints, ...document.analysis.actions].map((item) => `- ${item.text}`)].join("\n").slice(0, PART_CHARS / 2);

  const reply = parseReply(
    await generate({ userId: req.userId, task: "documentCompare", messages: compareMessages(await textOf(first), await textOf(second)) })
  );
  const answer = { similarities: strings(reply.similarities), differences: strings(reply.differences), basis: whole ? "full text" : "summaries" };
  if (!answer.similarities.length && !answer.differences.length) throw new HttpError(502, "No comparison came back. Try again.");
  await recordUsage(req.userId, "document");
  const entry = await store(req.userId, id, otherId, `Compared with ${second.name}`.slice(0, 500), answer);
  res.json({ success: true, entry: { ...entry, other: second.name } });
};
