// The real API for browser tests: in-memory Postgres, fake AI and image services.
// Nothing here touches the real database, spends API quota or sends email.
import { register } from "node:module";

const fake = (body) => `data:text/javascript,${encodeURIComponent(body)}`;
const mocks = {
  db: fake("export default async (s, ...v) => globalThis.db(s, v);"),
  openai: fake("export default class { constructor() { this.chat = { completions: { create: (o) => globalThis.ai(o) } }; } }"),
};
register(fake(`
  const mocks = ${JSON.stringify(mocks)};
  export async function resolve(specifier, context, next) {
    if (specifier.endsWith('configs/db.js')) return { url: mocks.db, shortCircuit: true };
    if (specifier === 'openai') return { url: mocks.openai, shortCircuit: true };
    return next(specifier, context);
  }
`));

// Set before server.js loads .env, which never overrides these.
Object.assign(process.env, {
  PORT: "3997",
  CLIENT_URL: "http://localhost:5175",
  JWT_SECRET: "e2e-only-secret",
  DATABASE_URL: "",
  GROQ_API_KEY: "fake",
  CLIPDROP_API_KEY: "fake",
  CLOUDINARY_CLOUD_NAME: "e2e",
  CLOUDINARY_API_KEY: "fake",
  CLOUDINARY_API_SECRET: "fake",
  BREVO_API_KEY: "",
});

const { PGlite } = await import("@electric-sql/pglite");
const { migrate } = await import("../../utils/migrate.js");
const pg = new PGlite();
const run = async (text, values = []) => (await pg.query(text, values)).rows;
await migrate(run);
globalThis.db = (strings, values) => run(strings.reduce((text, part, i) => `${text}$${i}${part}`), values);

const paragraph = "Plain words that stand in for a generated paragraph about the chosen subject.";
const article = `## Introduction\n\n${paragraph}\n\n## Getting started\n\n${paragraph}\n\n## Conclusion\n\n${paragraph}\n\n**Keywords:** one, two`;
const part = { points: 10, note: "Fine." };
const report = {
  breakdown: { structure: part, impact: part, keywords: part, clarity: part },
  strengths: ["Clear skills list"],
  technicalSkills: ["React"],
  suggestions: ["Add measurable results"],
  verdict: "A workable start.",
};

globalThis.ai = async (options) => {
  const system = options.messages[0].content;
  let content = article;
  if (options.response_format) content = JSON.stringify(report);
  else if (system.includes("blog titles")) content = "A first idea\nA second idea\nA third idea";
  else if (system.includes("rewrite one section")) content = "## Introduction\n\nThis section was rewritten.";
  else if (system.includes("prompt engineer")) content = "Role: travel planner\nTask: plan three days in Goa";
  else if (system.includes("shorten prompts")) content = "Plan 3 days in Goa.";
  else if (system.includes("image generator")) content = "A more detailed description of the same subject";

  if (!options.stream) return { choices: [{ finish_reason: "stop", message: { content } }] };
  return (async function* () {
    for (const piece of content.match(/[\s\S]{1,60}/g)) yield { choices: [{ delta: { content: piece } }] };
    yield { choices: [{ delta: {}, finish_reason: "stop" }] };
  })();
};

const { v2: cloudinary } = await import("cloudinary");
let uploads = 0;
cloudinary.uploader.upload = async () => {
  uploads += 1;
  return { secure_url: `https://res.cloudinary.com/e2e/image/upload/v1/picture-${uploads}.png` };
};
cloudinary.uploader.destroy = async () => ({});

const realFetch = globalThis.fetch;
globalThis.fetch = (url, options) =>
  String(url).startsWith("https://clipdrop-api.co/")
    ? Promise.resolve(new Response(new Uint8Array([137, 80, 78, 71]), { status: 200 }))
    : realFetch(url, options);

await import("../../server.js");
