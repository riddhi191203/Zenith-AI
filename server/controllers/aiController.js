import fs from "fs";
import { createHash } from "crypto";
import pdf from "pdf-parse/lib/pdf-parse.js";
import { v2 as cloudinary } from "cloudinary";
import sql from "../configs/db.js";
import { HttpError } from "../utils/http.js";
import { parse, schemas } from "../utils/validate.js";
import { generate } from "../services/ai/aiService.js";
import { withImageAllowance } from "../services/ai/usage.js";
import {
  articleRequest,
  enhanceMessages,
  optimizeMessages,
  parseTitles,
  plainPrompt,
  promptMessages,
  sectionMessages,
  titleMessages,
} from "../services/prompts.js";
import { createImage, saveImage } from "../services/imageGeneration.js";
import { recordUsage } from "../services/usage.js";
import { parseReport, reportMarkdown, resumeMessages } from "../services/resume.js";

const MAX_RESUME_CHARS = 15000;

const saveCreation = (userId, prompt, content, type) => sql`
  INSERT INTO creations (user_id, prompt, content, type)
  VALUES (${userId}, ${prompt}, ${content}, ${type})
  RETURNING id
`;

const removeLocalFile = async (filePath) => {
  if (!filePath) return;
  await fs.promises.unlink(filePath).catch(() => {});
};

export const generateArticle = async (req, res) => {
  const input = parse(schemas.article, req.body);
  const { messages, maxTokens } = articleRequest(input);

  // Headers are set with the first words, so a failure before then is an ordinary JSON error.
  const write = (text) => {
    if (res.destroyed) return;
    if (!res.headersSent) {
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
    }
    res.write(text);
  };
  const content = await generate({ userId: req.userId, task: "article", messages, maxTokens, onText: input.stream ? write : undefined });

  // Drafts belong to Content Studio, which saves the finished post itself.
  if (!input.draft) await saveCreation(req.userId, input.title || input.topic, content, "article");
  await recordUsage(req.userId, "article");

  if (input.stream) return res.end();
  res.json({ success: true, content });
};

export const generateBlogTitle = async (req, res) => {
  const input = parse(schemas.titles, req.body);
  const reply = await generate({ userId: req.userId, task: "titles", messages: titleMessages(input) });
  const titles = parseTitles(reply).slice(0, input.count);
  if (!titles.length) throw new HttpError(502, "No titles came back. Try again.");
  const content = titles.map((title) => `- ${title}`).join("\n");

  if (!input.draft) await saveCreation(req.userId, input.topic, content, "blog-title");
  await recordUsage(req.userId, "blog-title");
  res.json({ success: true, titles, content });
};

export const rewriteSection = async (req, res) => {
  const input = parse(schemas.section, req.body);
  const content = await generate({ userId: req.userId, task: "section", messages: sectionMessages(input) });
  res.json({ success: true, content });
};

export const enhancePrompt = async (req, res) => {
  const input = parse(schemas.enhance, req.body);
  const content = await generate({ userId: req.userId, task: "enhance", messages: enhanceMessages(input) });
  res.json({ success: true, content: content.trim().slice(0, 1000) });
};

const promptTool = (task, schema, messages, tidy = (text) => text.trim()) => async (req, res) => {
  const input = parse(schema, req.body);
  const content = tidy(await generate({ userId: req.userId, task, messages: messages(input) }));
  await saveCreation(req.userId, input.idea || input.prompt.slice(0, 200), content, "prompt");
  await recordUsage(req.userId, "prompt");
  res.json({ success: true, content });
};

export const generatePrompt = promptTool("prompt", schemas.generatePrompt, promptMessages, plainPrompt);
export const optimizePrompt = promptTool("optimize", schemas.optimizePrompt, optimizeMessages);

export const generateImage = async (req, res) => {
  const input = parse(schemas.image, req.body);
  const url = await withImageAllowance(req.userId, "image", input, () => createImage(input));
  const id = input.draft ? undefined : await saveImage(req.userId, input.description, url, input.style, input.publish);
  await recordUsage(req.userId, "image");
  res.json({ success: true, content: url, id });
};

export const removeImageBackground = async (req, res) => {
  const image = req.file;

  try {
    if (!image) throw new HttpError(400, "No image uploaded");
    if (!process.env.CLIPDROP_API_KEY) throw new HttpError(503, "Background removal is not available right now");

    const bytes = await fs.promises.readFile(image.path);
    const input = createHash("sha256").update(bytes).digest("hex");
    const upload = await withImageAllowance(req.userId, "background-removal", input, async () => {
      const form = new FormData();
      form.append("image_file", new Blob([bytes], { type: image.mimetype }), "image");

      const response = await fetch("https://clipdrop-api.co/remove-background/v1", {
        method: "POST",
        headers: { "x-api-key": process.env.CLIPDROP_API_KEY, accept: "image/png" },
        body: form,
        signal: AbortSignal.timeout(60_000),
      });

      if (!response.ok) {
        console.error("ClipDrop failed:", response.status, await response.text());
        throw new HttpError(502, "Background removal failed. Try another image or try later.");
      }

      const output = Buffer.from(await response.arrayBuffer());
      return cloudinary.uploader.upload(`data:image/png;base64,${output.toString("base64")}`, {
        folder: "zenith-ai/background-removal",
      });
    });

    await saveCreation(req.userId, "Background removed", upload.secure_url, "image");
    await recordUsage(req.userId, "background-removal");
    res.json({ success: true, content: upload.secure_url });
  } finally {
    await removeLocalFile(image?.path);
  }
};

export const resumeReview = async (req, res) => {
  const resume = req.file;

  try {
    if (!resume) throw new HttpError(400, "No resume uploaded");
    const { jobDescription } = parse(schemas.resume, req.body);

    let resumeText;
    try {
      // A plain copy: the bundled PDF reader rejects some valid files given as a Node Buffer.
      resumeText = (await pdf(new Uint8Array(await fs.promises.readFile(resume.path)))).text.trim();
    } catch (error) {
      console.error("PDF parsing failed:", error.message);
      throw new HttpError(400, "Couldn't read this PDF. It may be damaged or password-protected.");
    }

    if (!resumeText) throw new HttpError(400, "No text found in this PDF. Scanned images aren't supported.");
    // Both share one request, which has to fit the free model's limit.
    if (resumeText.length + (jobDescription?.length || 0) > MAX_RESUME_CHARS) {
      throw new HttpError(400, jobDescription ? "The resume and job description are too long together." : "This resume is too long to review.");
    }

    const reply = await generate({ userId: req.userId, task: "resume", messages: resumeMessages(resumeText, jobDescription) });

    let report;
    try {
      report = parseReport(reply);
    } catch (error) {
      console.error("Resume report was not usable:", error.name);
      throw new HttpError(502, "The review came back incomplete. Try again.");
    }
    if (!jobDescription) report.match = null;

    const content = reportMarkdown(report);
    await saveCreation(req.userId, "Resume Review", content, "resume-review");
    await recordUsage(req.userId, "resume-review");
    res.json({ success: true, content, report });
  } finally {
    await removeLocalFile(resume?.path);
  }
};
