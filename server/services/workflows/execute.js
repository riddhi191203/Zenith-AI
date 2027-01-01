// Runs one step. Every AI call goes through the same layer and limits as the tools.
import { generate } from "../ai/aiService.js";
import { withImageAllowance } from "../ai/usage.js";
import { createImage, saveImage } from "../imageGeneration.js";
import { articleRequest, captionMessages, parseCaptions, parseTitles, titleMessages } from "../prompts.js";
import { recordUsage } from "../usage.js";
import { HttpError } from "../../utils/http.js";
import { STEP_TYPES } from "./steps.js";

// Captions only need the gist, and the free model has a small limit per minute.
const SOURCE_CHARS = 6000;

// The words a step works from: an earlier output's headline, or the topic.
const headline = (source, input) => source?.title || source?.items?.[0] || input;

const runners = {
  article: async ({ config, source, input, userId }) => {
    const chosen = source?.items?.[0];
    const { messages, maxTokens } = articleRequest({ ...config, topic: input, title: chosen });
    const reply = await generate({ userId, task: "article", messages, maxTokens });
    await recordUsage(userId, "article");
    const heading = reply.match(/^\s*#\s+(.+)/)?.[1].replace(/\*\*/g, "").trim();
    return { title: (chosen || heading || input).slice(0, 200), text: reply.replace(/^\s*#\s+.+\n+/, "").trim() };
  },

  titles: async ({ config, source, input, userId }) => {
    const topic = source ? `${source.title}\n${source.text.slice(0, 500)}` : input;
    const reply = await generate({ userId, task: "titles", messages: titleMessages({ ...config, topic, exclude: [] }) });
    const items = parseTitles(reply).slice(0, config.count);
    if (!items.length) throw new HttpError(502, "No titles came back. Try again.");
    await recordUsage(userId, "blog-title");
    return { items };
  },

  captions: async ({ config, source, input, userId }) => {
    const text = source?.text ? `${source.title}\n\n${source.text.slice(0, SOURCE_CHARS)}` : headline(source, input);
    const reply = await generate({ userId, task: "captions", messages: captionMessages({ ...config, source: text }) });
    const items = parseCaptions(reply).captions.slice(0, config.count);
    if (!items.length) throw new HttpError(502, "No captions came back. Try again.");
    await recordUsage(userId, "captions");
    return { items, platform: config.platform };
  },

  image: async ({ config, source, input, userId }) => {
    const description = source ? `cover image for "${headline(source, input)}". No text or lettering` : input;
    const picture = { description, ...config };
    const url = await withImageAllowance(userId, "image", picture, () => createImage(picture));
    const creationId = await saveImage(userId, description.slice(0, 1000), url, config.style);
    await recordUsage(userId, "image");
    return { url, creationId: Number(creationId) };
  },

  // No AI: puts the finished steps into one document.
  export: async ({ input, finished }) => {
    const parts = finished.map(({ type, output }) => {
      if (type === "article") return `## ${output.title}\n\n${output.text}`;
      if (type === "titles") return `## Title ideas\n\n${output.items.map((item) => `- ${item}`).join("\n")}`;
      if (type === "captions") return `## ${output.platform} captions\n\n${output.items.join("\n\n---\n\n")}`;
      if (type === "image") return `## Image\n\n![${input}](${output.url})`;
      return "";
    });
    return { title: input.slice(0, 200), text: [`# ${input}`, ...parts].filter(Boolean).join("\n\n") };
  },
};

export const runStep = (step, context) => {
  if (!STEP_TYPES[step.type]) throw new HttpError(400, "Unknown step.");
  return runners[step.type]({ ...context, config: step.config });
};
