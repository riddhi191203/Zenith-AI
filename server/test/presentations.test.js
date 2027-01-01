// Presentations on the real server and an in-memory Postgres; only the AI model and Cloudinary are fake.
import test from "node:test";
import assert from "node:assert";
import { register } from "node:module";
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";
import { migrate } from "../utils/migrate.js";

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

const PORT = 3991;
const BASE = `http://localhost:${PORT}`;
Object.assign(process.env, {
  PORT: String(PORT),
  JWT_SECRET: "test-secret",
  CLOUDINARY_CLOUD_NAME: "test",
  // Never the real one from .env.
  CLOUDFLARE_API_TOKEN: "",
  CLOUDINARY_CLOUD_NAME: "test",
  AI_DAILY_LIMIT_PER_USER: "1000",
  AI_DAILY_LIMIT: "100000",
});

const pg = new PGlite({ extensions: { vector } });
const run = async (text, values = []) => (await pg.query(text, values)).rows;
await migrate(run);
globalThis.db = (strings, values) => run(strings.reduce((text, part, i) => `${text}$${i}${part}`), values);

const asked = [];
globalThis.ai = async (options) => {
  asked.push(options);
  const content = JSON.stringify({ slides: [{ title: "**Water**", bullets: ["Sub"] }, { title: "Leaks", bullets: ["One", "Two", 3], notes: "Say it." }, { title: "" }] });
  return { choices: [{ finish_reason: "stop", message: { content } }] };
};
const { v2: cloudinary } = await import("cloudinary");
const destroyed = [];
cloudinary.uploader.destroy = async (id) => destroyed.push(id);

await import("../server.js");
await new Promise((resolve) => setTimeout(resolve, 500));

const call = async (method, path, body, token) => {
  const res = await fetch(BASE + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json().catch(() => null) };
};
const signUp = async (name) =>
  (await call("POST", "/api/auth/register", { name, email: `${name}@example.com`, password: "Secret-pass1" })).body.token;

const ann = await signUp("ann");
const bob = await signUp("bob");
const url = "https://res.cloudinary.com/test/image/upload/v1/mine.png";
await pg.query("INSERT INTO creations (user_id, prompt, content, type) SELECT id, 'p', $1, 'image' FROM users WHERE name = 'ann'", [url]);

const deck = async (token, key, extra) => (await call("POST", "/api/presentations", { key, ...extra }, token)).body.id;
const open = async (token, id) => (await call("GET", `/api/presentations/${id}`, undefined, token)).body.presentation;
const save = (token, id, value) => call("PATCH", `/api/presentations/${id}`, { title: value.title, theme: value.theme, slides: value.slides }, token);

test("a topic becomes slides, once per press", async () => {
  const id = await deck(ann, "press-0001", { topic: "Water", slides: 5 });
  assert.equal(await deck(ann, "press-0001", { topic: "Water" }), id);
  assert.equal(asked.length, 1);
  const { title, slides } = await open(ann, id);
  assert.equal(title, "Water");
  assert.deepEqual(slides.map((item) => [item.layout, item.title, item.bullets]), [["title", "Water", ["Sub"]], ["bullets", "Leaks", ["One", "Two"]]]);
});

test("a blank deck uses no AI, and a document can be the source", async () => {
  const before = asked.length;
  await deck(ann, "blank-0001");
  assert.equal(asked.length, before);
  const { rows } = await pg.query("INSERT INTO documents (user_id, name, kind, chars, hash) SELECT id, 'd', 'txt', 20, 'h' FROM users WHERE name = 'ann' RETURNING id");
  await pg.query("INSERT INTO document_chunks (document_id, position, ref, text) VALUES ($1, 1, 'Part 1', 'The barrel plan.')", [rows[0].id]);
  await deck(ann, "doc-00001", { documentId: Number(rows[0].id) });
  assert.match(asked.at(-1).messages[1].content, /barrel plan/);
  assert.equal((await call("POST", "/api/presentations", { key: "doc-00002", documentId: Number(rows[0].id) }, bob)).status, 404);
});

test("only your own images go in, and they survive until nothing uses them", async () => {
  const id = await deck(ann, "image-0001");
  const value = await open(ann, id);
  value.slides[0].image = "https://res.cloudinary.com/test/image/upload/v1/other.png";
  assert.equal((await save(ann, id, value)).status, 400);
  value.slides[0].image = url;
  assert.equal((await save(ann, id, value)).status, 200);

  const { rows } = await pg.query("SELECT id FROM creations WHERE content = $1", [url]);
  await call("DELETE", `/api/user/creations/${rows[0].id}`, undefined, ann);
  assert.deepEqual(destroyed, []);
  assert.equal((await save(ann, id, value)).status, 200);
  await call("DELETE", `/api/presentations/${id}`, undefined, ann);
  assert.deepEqual(destroyed, ["mine"]);
});

test("bad decks are refused and one person's are closed to another", async () => {
  const id = await deck(ann, "closed-001");
  const value = await open(ann, id);
  assert.equal((await save(ann, id, { ...value, slides: [] })).status, 400);
  assert.equal((await save(ann, id, { ...value, theme: "neon" })).status, 400);
  assert.equal((await save(bob, id, value)).status, 404);
  assert.equal((await call("GET", `/api/presentations/${id}`, undefined, bob)).status, 404);
  assert.equal((await call("DELETE", `/api/presentations/${id}`, undefined, bob)).status, 404);
  assert.deepEqual((await call("GET", "/api/presentations", undefined, bob)).body.presentations, []);
});

test.after(() => setTimeout(() => process.exit(0), 100));
