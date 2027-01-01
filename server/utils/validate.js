import { z } from "zod";
import { HttpError } from "./http.js";

const text = (label, max, min = 1) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .min(min, min > 1 ? `${label} must be at least ${min} characters.` : `${label} is required.`)
    .max(max, `${label} is too long.`);

const email = z
  .string({ error: "Email is required." })
  .trim()
  .toLowerCase()
  .max(254, "Email is too long.")
  .pipe(z.email("Enter a valid email address."));

// bcrypt ignores everything past 72 bytes.
const newPassword = z
  .string({ error: "Password is required." })
  .min(8, "Password must be at least 8 characters.")
  .max(72, "Password must be 72 characters or fewer.")
  // Keep in step with client/src/utils/password.js.
  .regex(/[a-z]/, "Password needs a lowercase letter.")
  .regex(/[A-Z]/, "Password needs an uppercase letter.")
  .regex(/[0-9]/, "Password needs a number.")
  .regex(/[^A-Za-z0-9]/, "Password needs a symbol.");

const flag = z.boolean().default(false);
const optional = (label, max) => z.string().trim().max(max, `${label} is too long.`).optional();
const caption = optional("Caption", 200);
// Lowercase, without "#", no repeats.
const tags = z
  .array(z.string().max(31, "Tags can be up to 30 characters."))
  .max(10)
  .default([])
  .transform((list) => [...new Set(list.map((tag) => tag.replace(/#/g, "").trim().toLowerCase()).filter(Boolean))])
  .refine((list) => list.length <= 5, "Use up to 5 tags.");
const writing = {
  audience: optional("Audience", 100),
  tone: optional("Tone", 40),
  language: optional("Language", 40),
};

const platform = z.enum(["Instagram", "LinkedIn", "X"], { error: "Choose a platform." });
const socialDraft = {
  platform,
  campaign: z.string().trim().max(60, "Campaign is too long.").default(""),
  body: z.string().max(5000, "Post is too long.").default(""),
  scheduledAt: z.iso.datetime({ error: "Choose a valid date and time." }).nullable().default(null),
};

const theme = z.enum(["light", "dark", "warm", "forest"]);
const slide = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,24}$/i),
  layout: z.enum(["title", "bullets", "split", "image"]),
  title: z.string().max(150, "Slide titles can have up to 150 characters."),
  bullets: z.array(z.string().max(300, "A bullet can have up to 300 characters.")).max(8, "Use up to 8 bullets a slide."),
  notes: z.string().max(2000, "Notes are too long.").default(""),
  image: z.string().max(500).default(""),
});

const short = (max) => z.string().max(max, "That text is too long.").default("");
const lines = (count, max) => z.array(short(max)).max(count, `Use up to ${count} lines.`).default([]);

const workType = z.enum(["article", "post", "image", "blog-title", "resume-review", "prompt", "draft", "social", "document", "presentation", "brand", "workflow"], { error: "Choose a type." });
const folderName = text("Project name", 60);

export const schemas = {
  work: z.object({
    q: optional("Search", 100),
    type: workType.optional(),
    // A project's id, or "none" for items in no project.
    folder: z.string().regex(/^(none|\d{1,15})$/, "Invalid request.").optional(),
    sort: z.enum(["newest", "oldest", "name"]).default("newest"),
    page: z.coerce.number().int().min(1).max(500).default(1),
  }),
  newFolder: z.object({ key: z.string().regex(/^[a-z0-9-]{8,60}$/i, "Invalid request."), name: folderName }),
  folderName: z.object({ name: folderName }),
  move: z.object({ type: workType, id: z.coerce.number().int().positive(), folderId: z.number().int().positive().nullable() }),
  newBrand: z.object({
    key: z.string().regex(/^[a-z0-9-]{8,60}$/i, "Invalid request."),
    brief: z.string().trim().max(1000, "Brief is too long.").default(""),
    audience: optional("Audience", 100),
    tone: optional("Tone", 40),
    language: optional("Language", 40),
  }),
  brand: z.object({
    brief: short(1000),
    names: lines(12, 60),
    taglines: lines(12, 120),
    name: text("Name", 60),
    tagline: short(120),
    description: short(1000),
    audience: short(500),
    personality: lines(8, 30),
    voiceDo: lines(8, 200),
    voiceDont: lines(8, 200),
    color: z.string().regex(/^#[0-9a-f]{6}$/i, "Choose a colour."),
    scheme: z.enum(["complement", "neighbours", "triad", "single"]),
    fonts: z.enum(["modern", "editorial", "friendly", "technical"]),
    mark: z.enum(["circle", "square", "stack", "wave"]),
  }),
  newPresentation: z.object({
    key: z.string().regex(/^[a-z0-9-]{8,60}$/i, "Invalid request."),
    topic: z.string().trim().max(2000, "Topic is too long.").default(""),
    documentId: z.coerce.number().int().positive().optional(),
    slides: z.number().int().min(4).max(12).default(8),
    theme: theme.default("light"),
    tone: optional("Tone", 40),
    audience: optional("Audience", 100),
    language: optional("Language", 40),
  }),
  presentation: z.object({
    title: text("Title", 150),
    theme,
    slides: z.array(slide).min(1, "Keep at least one slide.").max(30, "A deck can have up to 30 slides."),
  }),
  documentSearch: z.object({ q: z.string().trim().max(100).optional() }),
  question: z.object({ question: text("Question", 500, 3) }),
  compare: z.object({ otherId: z.coerce.number().int().positive() }),
  socialGenerate: z.object({
    source: text("Topic or article", 6000, 3),
    platform,
    count: z.number().int().min(1).max(5).default(3),
    length: z.enum(["", "short", "long"]).default(""),
    tone: optional("Tone", 40),
    language: optional("Language", 40),
  }),
  socialDraft: z.object(socialDraft),
  newSocialDraft: z.object({ ...socialDraft, key: z.string().regex(/^[a-z0-9-]{8,60}$/i, "Invalid request.") }),
  register: z.object({ name: text("Name", 80), email, password: newPassword }),
  // Old accounts may not meet today's rules, so sign-in only checks presence.
  login: z.object({ email, password: z.string({ error: "Password is required." }).min(1, "Password is required.").max(200) }),
  forgotPassword: z.object({ email }),
  resetPassword: z.object({ token: text("Reset token", 200), password: newPassword }),
  profile: z.object({ name: text("Name", 80) }),
  changePassword: z.object({ currentPassword: text("Current password", 200), password: newPassword }),
  article: z.object({
    topic: text("Topic", 1000),
    title: text("Title", 200).optional(),
    length: z.number().default(1200),
    stream: flag,
    draft: flag,
    ...writing,
    style: optional("Writing style", 40),
    category: optional("Category", 40),
    purpose: optional("Purpose", 100),
  }),
  titles: z.object({
    topic: text("Topic", 300),
    category: optional("Category", 40),
    format: optional("Format", 40),
    count: z.number().int().min(1).max(15).default(10),
    exclude: z.array(z.string().max(200)).max(30).default([]),
    draft: flag,
    ...writing,
  }),
  section: z.object({
    topic: text("Topic", 1000),
    section: text("Section", 8000),
    instructions: optional("Instructions", 300),
    ...writing,
  }),
  generatePrompt: z.object({
    idea: text("Idea", 2000, 3),
    tool: optional("AI tool", 60),
    kind: z.enum(["simple", "detailed", "technical"], { error: "Choose a kind of prompt." }).default("detailed"),
  }),
  optimizePrompt: z.object({ prompt: text("Prompt", 8000, 20) }),
  enhance: z.object({ description: text("Description", 1000), style: optional("Style", 40) }),
  image: z.object({
    description: text("Description", 1000),
    style: text("Style", 40).default("Realistic"),
    ratio: z.enum(["1:1", "16:9", "9:16", "4:3"], { error: "Choose an aspect ratio." }).default("1:1"),
    publish: flag,
    draft: flag,
  }),
  resume: z.object({ jobDescription: optional("Job description", 4000) }),
  saveArticle: z.object({
    id: z.coerce.number().int().positive().optional(),
    title: text("Title", 5000),
    content: text("Article", 50000),
  }),
  publish: z.object({ id: z.coerce.number().int().positive(), publish: z.boolean(), caption, tags: tags.optional() }),
  postDetails: z.object({ caption, tags }),
  comment: z.object({ text: text("Comment", 500) }),
  report: z.object({ reason: text("Reason", 200) }),
  feed: z.object({
    q: optional("Search", 100),
    sort: z.enum(["latest", "trending", "liked"]).default("latest"),
    view: z.enum(["all", "saved", "mine"]).default("all"),
    type: z.enum(["image", "post"]).optional(),
    style: optional("Style", 40),
    creator: optional("Creator", 60),
    page: z.coerce.number().int().min(1).max(200).default(1),
  }),
  id: z.object({ id: z.coerce.number().int().positive() }),
  rename: z.object({ title: text("Title", 200) }),
  history: z.object({
    q: optional("Search", 100),
    type: z.enum(["article", "blog-title", "image", "resume-review", "post", "prompt"]).optional(),
    sort: z.enum(["newest", "oldest"]).default("newest"),
    page: z.coerce.number().int().min(1).max(500).default(1),
  }),
  // Steps are checked in services/workflows/steps.js.
  workflow: z.object({ name: text("Name", 120), steps: z.array(z.unknown(), { error: "Add at least one step." }) }),
  run: z.object({ input: text("Topic", 300), key: z.string().regex(/^[a-z0-9-]{8,60}$/i, "Invalid request.") }),
  // Unknown fields are dropped, so a project only ever holds studio fields.
  project: z.object({
    status: z.enum(["draft", "complete"]).default("draft"),
    data: z.object({
      topic: z.string().max(300),
      title: z.string().max(200).default(""),
      article: z.string().max(50000, "Article is too long.").default(""),
      cover: z.string().max(500).default(""),
      style: z.string().max(40).default("Realistic"),
      length: z.number().default(1200),
      audience: z.string().max(100).default(""),
      category: z.string().max(40).default(""),
      tone: z.string().max(40).default(""),
      language: z.string().max(40).default(""),
      purpose: z.string().max(100).default(""),
      writingStyle: z.string().max(40).default(""),
      key: z.string().max(40).default(""),
      titles: z.array(z.string().max(300)).max(30).default([]),
      favourites: z.array(z.string().max(300)).max(60).default([]),
      publish: z.boolean().default(false),
      postId: z.number().int().positive().nullish(),
    }),
  }),
  post: z.object({
    id: z.coerce.number().int().positive().optional(),
    title: text("Title", 200),
    article: text("Article", 50000),
    coverUrl: z.string().max(500).nullish(),
    publish: flag,
  }),
};

export const parse = (schema, body) => {
  const result = schema.safeParse(body ?? {});
  if (!result.success) throw new HttpError(400, result.error.issues[0].message);
  return result.data;
};
