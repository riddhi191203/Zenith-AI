import OpenAI from "openai";
import fs from "fs";
import pdf from "pdf-parse/lib/pdf-parse.js";
import { v2 as cloudinary } from "cloudinary";
import sql from "../configs/db.js";
import { HttpError } from "../utils/http.js";
import { parse, schemas } from "../utils/validate.js";
import {
  IMAGE_SIZES,
  articleRequest,
  enhanceMessages,
  imagePrompt,
  optimizeMessages,
  parseTitles,
  plainPrompt,
  promptMessages,
  sectionMessages,
  titleMessages,
} from "../services/prompts.js";
import { recordUsage } from "../services/usage.js";
import { parseReport, reportMarkdown, resumeMessages } from "../services/resume.js";

const AI = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
  timeout: 60_000,
  maxRetries: 1,
});

const GROQ_MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
const MAX_RESUME_CHARS = 15000;
const CUT_OFF_MESSAGE = "The response was cut off. Please try again.";

const complete = async (options) => {
  try {
    return await AI.chat.completions.create({ model: GROQ_MODEL, reasoning_effort: "low", ...options });
  } catch (error) {
    console.error("Groq request failed:", error.status, error.message);
    throw new HttpError(
      error.status === 429 ? 429 : 502,
      error.status === 429 ? "The AI service is busy. Wait a minute and try again." : "The AI service didn't respond. Try again."
    );
  }
};

const completedText = (completion) => {
  const choice = completion.choices[0];
  if (choice.finish_reason === "length" || !choice.message.content) throw new HttpError(502, CUT_OFF_MESSAGE);
  return choice.message.content;
};

const saveCreation = (userId, prompt, content, type, publish = false) => sql`
  INSERT INTO creations (user_id, prompt, content, type, publish)
  VALUES (${userId}, ${prompt}, ${content}, ${type}, ${publish})
  RETURNING id
`;

const removeLocalFile = async (filePath) => {
  if (!filePath) return;
  await fs.promises.unlink(filePath).catch(() => {});
};

export const generateArticle = async (req, res) => {
  const input = parse(schemas.article, req.body);
  const { messages, maxTokens } = articleRequest(input);
  const completion = await complete({ messages, max_tokens: maxTokens, temperature: 0.7, stream: input.stream });

  let content = "";

  if (input.stream) {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");

    let finishReason;
    for await (const chunk of completion) {
      finishReason = chunk.choices[0]?.finish_reason || finishReason;
      const text = chunk.choices[0]?.delta?.content;
      if (!text) continue;
      content += text;
      if (!res.destroyed) res.write(text);
    }
    // Never save half an article as if it were finished.
    if (finishReason !== "stop" || !content) throw new HttpError(502, CUT_OFF_MESSAGE);
  } else {
    content = completedText(completion);
  }

  // Drafts belong to Content Studio, which saves the finished post itself.
  if (!input.draft) await saveCreation(req.userId, input.title || input.topic, content, "article");
  await recordUsage(req.userId, "article");

  if (input.stream) return res.end();
  res.json({ success: true, content });
};

export const generateBlogTitle = async (req, res) => {
  const input = parse(schemas.titles, req.body);
  const reply = completedText(
    await complete({ messages: titleMessages(input), max_tokens: 1500, temperature: 0.8 })
  );
  const titles = parseTitles(reply).slice(0, input.count);
  if (!titles.length) throw new HttpError(502, "No titles came back. Try again.");
  const content = titles.map((title) => `- ${title}`).join("\n");

  if (!input.draft) await saveCreation(req.userId, input.topic, content, "blog-title");
  await recordUsage(req.userId, "blog-title");
  res.json({ success: true, titles, content });
};

export const rewriteSection = async (req, res) => {
  const input = parse(schemas.section, req.body);
  const content = completedText(
    await complete({ messages: sectionMessages(input), max_tokens: 2500, temperature: 0.7 })
  );
  res.json({ success: true, content });
};

export const enhancePrompt = async (req, res) => {
  const input = parse(schemas.enhance, req.body);
  const content = completedText(
    await complete({ messages: enhanceMessages(input), max_tokens: 800, temperature: 0.8 })
  );
  res.json({ success: true, content: content.trim().slice(0, 1000) });
};

const promptTool = (schema, messages, maxTokens, temperature, tidy = (text) => text.trim()) => async (req, res) => {
  const input = parse(schema, req.body);
  const content = tidy(completedText(await complete({ messages: messages(input), max_tokens: maxTokens, temperature })));
  await saveCreation(req.userId, input.idea || input.prompt.slice(0, 200), content, "prompt");
  await recordUsage(req.userId, "prompt");
  res.json({ success: true, content });
};

export const generatePrompt = promptTool(schemas.generatePrompt, promptMessages, 2000, 0.4, plainPrompt);
// Low temperature: the meaning must not drift. Room for the longest prompt plus reasoning.
export const optimizePrompt = promptTool(schemas.optimizePrompt, optimizeMessages, 4000, 0.2);

export const generateImage = async (req, res) => {
  const input = parse(schemas.image, req.body);
  const seed = Math.floor(Math.random() * 100000);
  const [width, height] = IMAGE_SIZES[input.ratio];
  const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(imagePrompt(input))}?seed=${seed}&width=${width}&height=${height}`;

  let upload;
  try {
    upload = await cloudinary.uploader.upload(imageUrl, { timeout: 90_000 });
  } catch (error) {
    // Cloudinary fetches the image, so the free service's refusals surface here.
    console.error("Image generation failed:", error.message);
    throw new HttpError(503, "The free image service is busy. Wait a minute and try again.");
  }

  const [saved] = input.draft
    ? []
    : await saveCreation(req.userId, input.description, upload.secure_url, "image", input.publish);
  if (saved) {
    // Lets the community be filtered by style.
    await sql`
      UPDATE creations SET style = ${input.style}, published_at = CASE WHEN publish THEN NOW() END WHERE id = ${saved.id}
    `;
  }
  await recordUsage(req.userId, "image");
  res.json({ success: true, content: upload.secure_url, id: saved?.id });
};

export const removeImageBackground = async (req, res) => {
  const image = req.file;

  try {
    if (!image) throw new HttpError(400, "No image uploaded");
    if (!process.env.CLIPDROP_API_KEY) throw new HttpError(503, "Background removal is not available right now");

    const form = new FormData();
    form.append("image_file", new Blob([await fs.promises.readFile(image.path)], { type: image.mimetype }), "image");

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
    const upload = await cloudinary.uploader.upload(`data:image/png;base64,${output.toString("base64")}`, {
      folder: "zenith-ai/background-removal",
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

    const reply = completedText(
      await complete({
        messages: resumeMessages(resumeText, jobDescription),
        response_format: { type: "json_object" },
        max_tokens: 3500,
        temperature: 0.3,
      })
    );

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
