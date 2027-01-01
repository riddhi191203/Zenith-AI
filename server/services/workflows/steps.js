// What each step takes and gives, checked before a workflow is saved or run.
import { z } from "zod";
import { HttpError } from "../../utils/http.js";

export const MAX_STEPS = 8;

export const STEP_TYPES = {
  article: { label: "Article", accepts: ["topic", "titles"], produces: "article" },
  titles: { label: "Blog titles", accepts: ["topic", "article"], produces: "titles" },
  captions: { label: "Social captions", accepts: ["topic", "article", "titles"], produces: "captions" },
  image: { label: "Image", accepts: ["topic", "article", "titles"], produces: "image" },
  // Gathers every finished step, so it takes no single input.
  export: { label: "Export", accepts: [], produces: "document" },
};

const short = (max) => z.string().trim().max(max).default("");
const writing = { tone: short(40), language: short(40) };
const configs = {
  article: z.object({ length: z.union([z.literal(800), z.literal(1200), z.literal(1600)]).default(1200), audience: short(100), ...writing }),
  titles: z.object({ count: z.number().int().min(1).max(10).default(5), ...writing }),
  captions: z.object({
    platform: z.enum(["Instagram", "LinkedIn", "X"]).default("Instagram"),
    count: z.number().int().min(1).max(5).default(3),
    ...writing,
  }),
  image: z.object({
    style: z.string().trim().min(1).max(40).default("Realistic"),
    ratio: z.enum(["1:1", "16:9", "9:16", "4:3"]).default("16:9"),
  }),
  export: z.object({}),
};

const stepSchema = z.object({
  id: z.string().regex(/^[a-z0-9]{1,24}$/),
  type: z.enum(Object.keys(STEP_TYPES)),
  from: z.string().max(24).nullish(),
  config: z.record(z.string(), z.unknown()).default({}),
});

const fail = (message) => {
  throw new HttpError(400, message);
};

// A step may only read the topic or an earlier step, so there can be no loops.
export const checkSteps = (raw) => {
  const parsed = z.array(stepSchema).min(1).max(MAX_STEPS).safeParse(raw);
  if (!parsed.success) fail(`A workflow needs 1 to ${MAX_STEPS} valid steps.`);

  const seen = new Map();
  return parsed.data.map((step, index) => {
    const { label, accepts } = STEP_TYPES[step.type];
    const name = `Step ${index + 1} (${label})`;
    if (step.id === "input" || seen.has(step.id)) fail("Each step needs its own id.");

    const config = configs[step.type].safeParse(step.config);
    if (!config.success) fail(`${name} has a setting that isn't allowed.`);

    let from = null;
    if (step.type === "export") {
      if (index !== parsed.data.length - 1) fail("Export has to be the last step.");
    } else {
      from = step.from || "input";
      const gives = from === "input" ? "topic" : seen.get(from);
      if (!gives) fail(`${name} has to use the topic or an earlier step.`);
      if (!accepts.includes(gives)) fail(`${name} can't use the output of that step.`);
    }

    seen.set(step.id, STEP_TYPES[step.type].produces);
    return { id: step.id, type: step.type, from, config: config.data };
  });
};

const list = z.array(z.string().trim().min(1).max(3000)).min(1).max(15);
// What a person may change in each kind of output. Images are redrawn, not edited.
export const editableOutput = {
  article: z.object({ title: z.string().trim().min(1).max(200), text: z.string().trim().min(1).max(50000) }),
  titles: z.object({ items: list }),
  captions: z.object({ items: list }),
  export: z.object({ text: z.string().trim().min(1).max(200000) }),
};
