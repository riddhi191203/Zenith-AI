// The workspace on the real server and an in-memory Postgres; nothing here needs the AI model.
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

const PORT = 3993;
const BASE = `http://localhost:${PORT}`;
Object.assign(process.env, {
  PORT: String(PORT),
  JWT_SECRET: "test-secret",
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

globalThis.ai = async () => {
  throw new Error("No AI here");
};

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
const userOf = async (name) => (await pg.query("SELECT id FROM users WHERE name = $1", [name])).rows[0].id;
const annId = await userOf("ann");

// One of everything.
const add = (text, values) => pg.query(text, [annId, ...values]);
await add("INSERT INTO creations (user_id, prompt, content, type) VALUES ($1, $2, 'c', 'article')", ["Alpha article"]);
await add("INSERT INTO projects (user_id, name, status, data) VALUES ($1, $2, 'draft', '{}')", ["Bravo draft"]);
await add("INSERT INTO projects (user_id, name, status, data) VALUES ($1, $2, 'complete', '{}')", ["Finished one"]);
await add("INSERT INTO social_drafts (user_id, key, platform, body) VALUES ($1, 'k1', 'X', $2)", ["Charlie post"]);
await add("INSERT INTO documents (user_id, name, kind, chars, hash) VALUES ($1, $2, 'txt', 1, 'h')", ["Delta.txt"]);
await add("INSERT INTO presentations (user_id, key, title, slides) VALUES ($1, 'k1', $2, '[]')", ["Echo deck"]);
await add("INSERT INTO brand_kits (user_id, key, data) VALUES ($1, 'k1', jsonb_build_object('name', $2::text))", ["Foxtrot brand"]);
await add("INSERT INTO workflows (user_id, name, steps) VALUES ($1, $2, '[]')", ["Golf flow"]);

const list = async (token, query = "") => (await call("GET", `/api/workspace/items${query}`, undefined, token)).body.items;
const folders = async (token) => (await call("GET", "/api/workspace/folders", undefined, token)).body.folders;
const make = async (token, name, key = `key-${name}-000`) => (await call("POST", "/api/workspace/folders", { key, name }, token)).body.id;
const move = (token, type, id, folderId) => call("PUT", "/api/workspace/items/folder", { type, id: Number(id), folderId }, token);

test("every kind of item is listed, searched, filtered and sorted", async () => {
  assert.deepEqual((await list(ann, "?sort=name")).map((item) => item.type), ["article", "draft", "social", "document", "presentation", "brand", "workflow"]);
  assert.deepEqual((await list(ann, "?q=echo")).map((item) => item.title), ["Echo deck"]);
  assert.deepEqual((await list(ann, "?type=brand")).map((item) => item.title), ["Foxtrot brand"]);
  assert.equal((await list(ann, "?q=%25")).length, 0);
  assert.equal((await call("GET", "/api/workspace/items?type=nonsense", undefined, ann)).status, 400);
});

test("items go into a project, and deleting it keeps them", async () => {
  const launch = await make(ann, "Launch");
  assert.equal(await make(ann, "Launch"), launch);
  const other = await make(ann, "Other");
  const [deck] = await list(ann, "?type=presentation");
  const [post] = await list(ann, "?type=social");
  await move(ann, "presentation", deck.id, Number(launch));
  await move(ann, "social", post.id, Number(other));
  await move(ann, "social", post.id, Number(launch));
  assert.deepEqual((await folders(ann)).map((item) => [item.name, item.count]), [["Launch", 2], ["Other", 0]]);
  assert.equal((await list(ann, `?folder=${launch}`)).length, 2);
  assert.equal((await list(ann, "?folder=none")).length, 5);

  // A deleted item stops being counted.
  await call("DELETE", `/api/social/drafts/${post.id}`, undefined, ann);
  assert.equal((await folders(ann))[0].count, 1);
  await call("PATCH", `/api/workspace/folders/${launch}`, { name: "Spring" }, ann);
  await call("DELETE", `/api/workspace/folders/${launch}`, undefined, ann);
  assert.equal((await list(ann, "?type=presentation"))[0].folder_id, null);
});

test("one person's work and projects are closed to another", async () => {
  const mine = Number(await make(bob, "Bobs"));
  const [deck] = await list(ann, "?type=presentation");
  assert.equal((await list(bob)).length, 0);
  assert.equal((await move(bob, "presentation", deck.id, mine)).status, 404);
  assert.equal((await move(ann, "presentation", deck.id, mine)).status, 404);
  assert.equal((await call("PATCH", `/api/workspace/folders/${mine}`, { name: "x" }, ann)).status, 404);
  assert.equal((await call("DELETE", `/api/workspace/folders/${mine}`, undefined, ann)).status, 404);
  assert.equal((await call("GET", "/api/workspace/items")).status, 401);
});

test.after(() => setTimeout(() => process.exit(0), 100));
