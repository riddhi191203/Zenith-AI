// Runs the real server on an in-memory Postgres; only the AI model and Cloudinary are fake.
import test from "node:test";
import assert from "node:assert";
import { register } from "node:module";
import { deflateRawSync } from "node:zlib";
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

const PORT = 3971;
const BASE = `http://localhost:${PORT}`;
Object.assign(process.env, { PORT: String(PORT), JWT_SECRET: "test-secret",
  // Never the real one from .env.
  CLOUDFLARE_API_TOKEN: "", CLOUDINARY_CLOUD_NAME: "test" });
// High enough to stay out of the way; the limit tests lower them.
const roomy = { AI_DAILY_LIMIT_PER_USER: "1000", AI_DAILY_LIMIT: "100000" };
Object.assign(process.env, roomy, { GROQ_MODEL: "big-model", GROQ_LIGHT_MODEL: "small-model" });

const { unzippedSize } = await import("../services/documents/extract.js");
const pg = new PGlite({ extensions: { vector } });
const run = async (text, values = []) => (await pg.query(text, values)).rows;
await migrate(run);
globalThis.db = (strings, values) => run(strings.reduce((text, part, i) => `${text}$${i}${part}`), values);

let reply = "Text";
let down = false;
globalThis.ai = async (options) => {
  if (down) throw Object.assign(new Error("provider down"), { status: 503 });
  await new Promise((resolve) => setTimeout(resolve, 30));
  return { choices: [{ finish_reason: "stop", message: { content: reply } }], options };
};

await import("../server.js");
await new Promise((resolve) => setTimeout(resolve, 500));

const call = async (method, path, body, token, extra) => {
  const res = await fetch(BASE + path, {
    method,
    headers: { ...(!(body instanceof FormData) && { "Content-Type": "application/json" }), ...(token && { Authorization: `Bearer ${token}` }), ...extra },
    body: body instanceof FormData || typeof body === "string" ? body : body && JSON.stringify(body),
  });
  return { status: res.status, headers: res.headers, body: await res.json().catch(() => null) };
};
const ann = (await call("POST", "/api/auth/register", { name: "ann", email: "ann@example.com", password: "Secret-pass1" })).body;
const rows = async (table) => Number((await run(`SELECT COUNT(*) AS n FROM ${table}`))[0].n);
const upload = (name, bytes) => {
  const form = new FormData();
  form.append("document", new Blob([bytes]), name);
  return call("POST", "/api/documents", form, ann.token);
};

// A zip whose one entry unpacks to far more than its directory admits to.
const lyingZip = (megabytes) => {
  const name = Buffer.from("word/document.xml");
  const data = deflateRawSync(Buffer.alloc(megabytes * 1024 * 1024));
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(8, 8);
  local.writeUInt32LE(data.length, 18);
  local.writeUInt32LE(100, 22);
  local.writeUInt16LE(name.length, 26);
  const entry = Buffer.alloc(46);
  entry.writeUInt32LE(0x02014b50, 0);
  entry.writeUInt16LE(8, 10);
  entry.writeUInt32LE(data.length, 20);
  entry.writeUInt32LE(100, 24);
  entry.writeUInt16LE(name.length, 28);
  const start = 30 + name.length + data.length;
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(46 + name.length, 12);
  end.writeUInt32LE(start, 16);
  return Buffer.concat([local, name, data, entry, name, end]);
};

test("a DOCX that hides its real size is refused before it is unpacked", () => {
  assert.equal(unzippedSize(lyingZip(1)), 1024 * 1024);
  assert.equal(unzippedSize(lyingZip(60)), Infinity);
});

test("text the database can't store is refused, not a server error", async () => {
  const res = await call("POST", "/api/user/save-article", { title: "a\u0000b", content: "text" }, ann.token);
  assert.equal(res.status, 400);
});

test("the same file sent twice at once is kept once", async () => {
  // Both requests look for the file before either saves it, as can happen on the real database.
  const query = globalThis.db;
  let waiting = [];
  globalThis.db = async (strings, values) => {
    const result = await query(strings, values);
    if (strings.join("?").includes("FROM documents WHERE user_id = ? AND hash") && waiting) {
      await new Promise((resolve) => {
        waiting.push(resolve);
        if (waiting.length === 2) {
          waiting.forEach((go) => go());
          waiting = null;
        }
      });
    }
    return result;
  };
  const [first, second] = await Promise.all([upload("a.txt", "Twice at once."), upload("b.txt", "Twice at once.")]);
  globalThis.db = query;
  assert.deepEqual([first.status, second.status], [200, 200]);
  assert.equal(first.body.id, second.body.id);
  assert.equal(await rows("documents"), 1);
});

test("saved items have a ceiling for each account", async () => {
  const steps = [{ id: "t", type: "titles" }];
  await run("INSERT INTO workflows (user_id, name, steps) SELECT $1, 'w', $2::jsonb FROM generate_series(1, 99)", [ann.user.id, JSON.stringify(steps)]);
  const last = await call("POST", "/api/workflows", { name: "last", steps }, ann.token);
  assert.equal(last.status, 200);
  assert.equal((await call("POST", "/api/workflows", { name: "over", steps }, ann.token)).status, 409);
  assert.equal((await call("POST", `/api/workflows/${last.body.id}/duplicate`, undefined, ann.token)).status, 409);

  await run("INSERT INTO workflow_runs (workflow_id, user_id, input, steps, key) SELECT $1, $2, 'x', '[]', 'old-' || lpad(n::text, 8, '0') FROM generate_series(1, 500) n", [last.body.id, ann.user.id]);
  assert.equal((await call("POST", `/api/workflows/${last.body.id}/runs`, { input: "new", key: "run-key-0001" }, ann.token)).status, 409);
  // A repeat of a run already made still finds it.
  assert.equal((await call("POST", `/api/workflows/${last.body.id}/runs`, { input: "x", key: "old-00000001" }, ann.token)).status, 200);

  await run("INSERT INTO projects (user_id, name, data) SELECT $1, 'p', '{}' FROM generate_series(1, 200)", [ann.user.id]);
  assert.equal((await call("POST", "/api/projects", { data: { topic: "t" } }, ann.token)).status, 409);
});

test("when the AI provider is down nothing is saved or counted", async (t) => {
  t.mock.method(console, "error", () => {});
  const document = (await upload("down.txt", "Fix the tap on Friday.")).body.id;
  const before = { brand_kits: await rows("brand_kits"), presentations: await rows("presentations"), document_answers: await rows("document_answers"), creations: await rows("creations") };
  down = true;
  const attempts = [
    ["/api/brands", { key: "down-brand-1", brief: "Rain barrels" }],
    ["/api/presentations", { key: "down-deck-01", topic: "Water" }],
    [`/api/documents/${document}/analyse`],
    [`/api/documents/${document}/ask`, { question: "When is it due?" }],
    ["/api/social/generate", { source: "Saving water", platform: "X" }],
    ["/api/ai/generate-blog-title", { topic: "Water" }],
  ];
  for (const [path, body] of attempts) {
    const res = await call("POST", path, body, ann.token);
    assert.equal(res.status, 502, `${path}: ${res.body?.message}`);
    assert.doesNotMatch(res.body.message, /provider down/);
  }
  down = false;
  for (const [table, count] of Object.entries(before)) assert.equal(await rows(table), count, table);
  const [counted] = await run("SELECT COUNT(*) AS n FROM ai_requests WHERE user_id = $1 AND status <> 'failed'", [ann.user.id]);
  assert.equal(Number(counted.n), 0);
});

test("the daily AI limit covers every tool that uses the model", async (t) => {
  process.env.AI_DAILY_LIMIT_PER_USER = "0";
  t.after(() => (process.env.AI_DAILY_LIMIT_PER_USER = "1000"));
  const [{ id }] = await run("SELECT id FROM documents ORDER BY id LIMIT 1");
  for (const [path, body] of [
    ["/api/brands", { key: "cap-brand-01", brief: "Rain barrels" }],
    ["/api/presentations", { key: "cap-deck-001", topic: "Water" }],
    [`/api/documents/${id}/analyse`],
    ["/api/social/generate", { source: "Saving water", platform: "X" }],
  ]) {
    assert.equal((await call("POST", path, body, ann.token)).status, 429, path);
  }
});

test("pictures have their own daily allowance, and a failure doesn't use it", async (t) => {
  t.mock.method(console, "error", () => {});
  process.env.AI_IMAGE_DAILY_LIMIT_PER_USER = "2";
  t.after(() => delete process.env.AI_IMAGE_DAILY_LIMIT_PER_USER);
  const { v2: cloudinary } = await import("cloudinary");
  let broken = true;
  t.mock.method(cloudinary.uploader, "upload", async () => {
    if (broken) throw new Error("busy");
    return { secure_url: "https://res.cloudinary.com/test/image/upload/v1/a.png" };
  });
  const draw = (description) => call("POST", "/api/ai/generate-image", { description, draft: true }, ann.token);

  assert.equal((await draw("refused")).status, 503);
  broken = false;
  assert.equal((await draw("one")).status, 200);
  assert.equal((await draw("two")).status, 200);
  const over = await draw("three");
  assert.equal(over.status, 429);
  assert.match(over.body.message, /2 free images/);

  await run("DELETE FROM workflows");
  await run("DELETE FROM workflow_runs");
  const workflow = (await call("POST", "/api/workflows", { name: "Picture", steps: [{ id: "i", type: "image" }] }, ann.token)).body.id;
  const started = (await call("POST", `/api/workflows/${workflow}/runs`, { input: "A garden", key: "picture-run-1" }, ann.token)).body.id;
  assert.equal((await call("POST", `/api/workflows/runs/${started}/steps/0/run`, undefined, ann.token)).status, 429);
  // The text allowance is untouched.
  assert.equal((await call("POST", "/api/social/generate", { source: "Saving water", platform: "X" }, ann.token)).status, 502);
});

test("oversized bodies and other sites are turned away", async () => {
  const big = await call("POST", "/api/user/save-article", JSON.stringify({ title: "t", content: "a".repeat(400_000) }), ann.token);
  assert.equal(big.status, 413);
  const elsewhere = await call("GET", "/", undefined, undefined, { Origin: "https://elsewhere.example" });
  assert.equal(elsewhere.headers.get("access-control-allow-origin"), null);
});

test("every route added later refuses visitors and forged tokens", async () => {
  const routes = {
    GET: ["/api/workflows", "/api/workflows/step-types", "/api/workflows/1", "/api/workflows/1/runs", "/api/workflows/runs/1", "/api/social/drafts", "/api/social/drafts/1", "/api/documents", "/api/documents/1", "/api/presentations", "/api/presentations/1", "/api/brands", "/api/brands/1", "/api/workspace/items", "/api/workspace/folders"],
    POST: ["/api/workflows", "/api/workflows/1/duplicate", "/api/workflows/1/runs", "/api/workflows/runs/1/steps/0/run", "/api/social/generate", "/api/social/drafts", "/api/documents", "/api/documents/1/analyse", "/api/documents/1/ask", "/api/documents/1/compare", "/api/presentations", "/api/brands", "/api/workspace/folders"],
    PATCH: ["/api/workflows/1", "/api/workflows/runs/1/steps/0", "/api/social/drafts/1", "/api/presentations/1", "/api/brands/1", "/api/workspace/folders/1"],
    PUT: ["/api/workspace/items/folder"],
    DELETE: ["/api/workflows/1", "/api/workflows/runs/1", "/api/social/drafts/1", "/api/documents/1", "/api/presentations/1", "/api/brands/1", "/api/workspace/folders/1"],
  };
  const { default: jwt } = await import("jsonwebtoken");
  const forged = jwt.sign({ id: ann.user.id }, "not-the-secret");
  for (const [method, paths] of Object.entries(routes)) {
    for (const path of paths) {
      for (const token of [undefined, forged]) {
        assert.equal((await call(method, path, undefined, token)).status, 401, `${method} ${path}`);
      }
    }
  }
});

test.after(() => setTimeout(() => process.exit(0), 100));
