import sql from "../configs/db.js";
import { generate } from "../services/ai/aiService.js";
import { deckMessages, newSlide, parseDeck } from "../services/deck.js";
import { removeUnusedImages } from "../services/images.js";
import { recordUsage } from "../services/usage.js";
import { HttpError } from "../utils/http.js";
import { parse, schemas } from "../utils/validate.js";

const MAX_DECKS = 50;
// What fits in one request on the free model.
const MATERIAL_CHARS = 12_000;

const imagesOf = (slides) => slides.map((slide) => slide.image).filter(Boolean);

// A document's analysis, or its whole text when that is short enough.
const fromDocument = async (id, userId) => {
  const [document] = await sql`SELECT name, chars, analysis FROM documents WHERE id = ${id} AND user_id = ${userId}`;
  if (!document) throw new HttpError(404, "Document not found");

  if (document.chars <= MATERIAL_CHARS) {
    const chunks = await sql`SELECT text FROM document_chunks WHERE document_id = ${id} ORDER BY position`;
    return chunks.map((chunk) => chunk.text).join("\n\n");
  }
  if (!document.analysis) throw new HttpError(409, "This is a long document. Analyse it before making slides from it.");
  const { summary, keyPoints, actions } = document.analysis;
  return [document.name, summary, ...[...keyPoints, ...actions].map((item) => `- ${item.text}`)].join("\n").slice(0, MATERIAL_CHARS);
};

export const listPresentations = async (req, res) => {
  const presentations = await sql`
    SELECT id, title, theme, jsonb_array_length(slides) AS count, updated_at FROM presentations
    WHERE user_id = ${req.userId} ORDER BY updated_at DESC, id DESC
  `;
  res.json({ success: true, presentations });
};

// From a topic, from a document, or blank when neither is given.
export const createPresentation = async (req, res) => {
  const input = parse(schemas.newPresentation, req.body);
  const [existing] = await sql`SELECT id FROM presentations WHERE user_id = ${req.userId} AND key = ${input.key}`;
  if (existing) return res.json({ success: true, id: existing.id });

  const [{ count }] = await sql`SELECT COUNT(*) AS count FROM presentations WHERE user_id = ${req.userId}`;
  if (Number(count) >= MAX_DECKS) throw new HttpError(409, `You can keep ${MAX_DECKS} presentations. Delete one first.`);

  let slides = [newSlide("title", "Untitled presentation")];
  const material = input.documentId ? await fromDocument(input.documentId, req.userId) : input.topic;
  if (material) {
    const reply = await generate({ userId: req.userId, task: "deck", messages: deckMessages({ ...input, material }) });
    slides = parseDeck(reply, input.slides);
    if (!slides.length) throw new HttpError(502, "No slides came back. Try again.");
    await recordUsage(req.userId, "presentation");
  }

  const [presentation] = await sql`
    INSERT INTO presentations (user_id, key, title, theme, slides)
    VALUES (${req.userId}, ${input.key}, ${slides[0].title || "Untitled presentation"}, ${input.theme}, ${JSON.stringify(slides)}::jsonb)
    ON CONFLICT (user_id, key) DO UPDATE SET key = EXCLUDED.key
    RETURNING id
  `;
  res.json({ success: true, id: presentation.id });
};

const own = async (id, userId) => {
  const [presentation] = await sql`
    SELECT id, title, theme, slides, updated_at FROM presentations WHERE id = ${id} AND user_id = ${userId}
  `;
  if (!presentation) throw new HttpError(404, "Presentation not found");
  return presentation;
};

export const getPresentation = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  res.json({ success: true, presentation: await own(id, req.userId) });
};

export const updatePresentation = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  const { title, theme, slides } = parse(schemas.presentation, req.body);
  const before = imagesOf((await own(id, req.userId)).slides);

  // A picture added now has to be one of this person's own.
  for (const url of new Set(imagesOf(slides).filter((item) => !before.includes(item)))) {
    const [mine] = await sql`SELECT 1 AS found FROM creations WHERE user_id = ${req.userId} AND type = 'image' AND content = ${url} LIMIT 1`;
    if (!mine) throw new HttpError(400, "That image isn't in your library.");
  }

  await sql`
    UPDATE presentations SET title = ${title}, theme = ${theme}, slides = ${JSON.stringify(slides)}::jsonb, updated_at = NOW()
    WHERE id = ${id} AND user_id = ${req.userId}
  `;
  await removeUnusedImages(before.filter((url) => !imagesOf(slides).includes(url)));
  res.json({ success: true, id });
};

export const deletePresentation = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  const [gone] = await sql`DELETE FROM presentations WHERE id = ${id} AND user_id = ${req.userId} RETURNING slides`;
  if (!gone) throw new HttpError(404, "Presentation not found");
  await removeUnusedImages(imagesOf(gone.slides));
  res.json({ success: true, message: "Presentation deleted" });
};
