// Social drafts on the real server and an in-memory Postgres; only the AI model is fake.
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

const PORT = 3989;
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

const asked = [];
let reply = JSON.stringify({ captions: ["One", "Two", "Three"], hashtags: ["water", "#rain barrel", "#water", "#"] });
globalThis.ai = async (options) => {
  asked.push(options);
  return { choices: [{ finish_reason: "stop", message: { content: reply } }] };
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
const draft = { key: "first-press-1", platform: "X", campaign: "Launch", body: "Hello", scheduledAt: "2027-02-01T09:30:00.000Z" };

test("posts come back as variations with tidy hashtags", async () => {
  const res = await call("POST", "/api/social/generate", { source: "Rain barrels", platform: "LinkedIn", count: 2, length: "short" }, ann);
  assert.deepEqual([res.status, res.body.captions, res.body.hashtags], [200, ["One", "Two"], ["#water", "#rainbarrel"]]);
  assert.match(asked.at(-1).messages[0].content, /2 distinct LinkedIn.*one or two sentences/);
  assert.match(asked.at(-1).messages[1].content, /<source>\nRain barrels\n<\/source>/);
  assert.equal((await pg.query("SELECT COUNT(*)::int AS n FROM ai_requests")).rows[0].n, 1);
});

test("bad requests and unusable replies are refused", async (t) => {
  assert.equal((await call("POST", "/api/social/generate", { source: "x", platform: "X" }, ann)).status, 400);
  assert.equal((await call("POST", "/api/social/generate", { source: "Rain", platform: "Threads" }, ann)).status, 400);
  assert.equal((await call("POST", "/api/social/generate", { source: "Rain", platform: "X" })).status, 401);
  t.after(() => (reply = JSON.stringify({ captions: ["One"] })));
  reply = "Sorry, no.";
  assert.equal((await call("POST", "/api/social/generate", { source: "Rain", platform: "X" }, ann)).status, 502);
});

test("a draft is saved once, edited, listed and deleted", async () => {
  const first = await call("POST", "/api/social/drafts", draft, ann);
  const again = await call("POST", "/api/social/drafts", draft, ann);
  assert.equal(again.body.id, first.body.id);
  const changed = { ...draft, body: "Changed", scheduledAt: null };
  assert.equal((await call("PATCH", `/api/social/drafts/${first.body.id}`, changed, ann)).status, 200);
  const list = (await call("GET", "/api/social/drafts", undefined, ann)).body.drafts;
  assert.deepEqual(list.map((item) => [item.body, item.campaign, item.scheduled_at]), [["Changed", "Launch", null]]);
  assert.equal((await call("PATCH", `/api/social/drafts/${first.body.id}`, { ...draft, scheduledAt: "soon" }, ann)).status, 400);
  assert.equal((await call("DELETE", `/api/social/drafts/${first.body.id}`, undefined, ann)).status, 200);
  assert.equal((await call("GET", `/api/social/drafts/${first.body.id}`, undefined, ann)).status, 404);
});

test("one person's drafts are closed to another", async () => {
  const { id } = (await call("POST", "/api/social/drafts", draft, ann)).body;
  assert.equal((await call("GET", `/api/social/drafts/${id}`, undefined, bob)).status, 404);
  assert.equal((await call("PATCH", `/api/social/drafts/${id}`, draft, bob)).status, 404);
  assert.equal((await call("DELETE", `/api/social/drafts/${id}`, undefined, bob)).status, 404);
  assert.deepEqual((await call("GET", "/api/social/drafts", undefined, bob)).body.drafts, []);
  // The same key from another account is a separate draft.
  assert.notEqual((await call("POST", "/api/social/drafts", draft, bob)).body.id, id);
});

test.after(() => setTimeout(() => process.exit(0), 100));
