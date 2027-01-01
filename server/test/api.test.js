// Runs the real server on an in-memory Postgres; only the AI model and Cloudinary are fake.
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

const PORT = 3987;
const BASE = `http://localhost:${PORT}`;
Object.assign(process.env, { PORT: String(PORT), JWT_SECRET: "test-secret",
  // Never the real one from .env.
  CLOUDFLARE_API_TOKEN: "", CLOUDINARY_CLOUD_NAME: "test" });
// High enough to stay out of the way; the limit tests lower them.
const roomy = { AI_DAILY_LIMIT_PER_USER: "1000", AI_DAILY_LIMIT: "100000" };
Object.assign(process.env, roomy, { GROQ_MODEL: "big-model", GROQ_LIGHT_MODEL: "small-model" });

const pg = new PGlite({ extensions: { vector } });
const run = async (text, values = []) => (await pg.query(text, values)).rows;
await migrate(run);
globalThis.db = (strings, values) => run(strings.reduce((text, part, i) => `${text}$${i}${part}`), values);

let finish = "stop";
let lastRequest;
let reply = "Text";
// Lets a test refuse or delay the model.
let intercept;
globalThis.ai = async (options) => {
  lastRequest = options;
  await intercept?.(options);
  if (!options.stream) return { choices: [{ finish_reason: finish, message: { content: reply } }] };
  return (async function* () {
    yield { choices: [{ delta: { content: "Hello" } }] };
    yield { choices: [{ delta: {}, finish_reason: finish }] };
  })();
};

await import("../server.js");
await new Promise((resolve) => setTimeout(resolve, 500));

const call = async (method, path, body, token, extra) => {
  const res = await fetch(BASE + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }), ...extra },
    body: typeof body === "string" ? body : body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json().catch(() => null) };
};
const post = (path, body, token) => call("POST", path, body, token);
// Each test account arrives from its own address, so the sign-up limit doesn't apply across tests.
let visitor = 0;
const signUp = async (name) => {
  visitor += 1;
  const account = { name, email: `${name}@example.com`, password: "Secret-pass1" };
  return (await call("POST", "/api/auth/register", account, null, { "X-Forwarded-For": `10.0.0.${visitor}` })).body;
};
const count = async () => Number((await run("SELECT COUNT(*) AS n FROM creations"))[0].n);

const ann = await signUp("ann");
const bob = await signUp("bob");

const upload = (path, field, bytes, type, token) => {
  const form = new FormData();
  form.append(field, new Blob([bytes], { type }), "file");
  return fetch(BASE + path, { method: "POST", headers: token && { Authorization: `Bearer ${token}` }, body: form });
};

test("migrations can run again without changing anything", async () => {
  assert.deepEqual(await migrate(run), []);
});

test("sign-up stores a hash, returns no secrets and rejects bad input", async () => {
  assert.deepEqual(Object.keys(ann.user).sort(), ["email", "id", "name"]);
  const [row] = await run("SELECT password FROM users WHERE email = 'ann@example.com'");
  assert.notEqual(row.password, "Secret-pass1");

  const again = await post("/api/auth/register", { name: "x", email: "ANN@example.com ", password: "Secret-pass1" });
  assert.equal(again.status, 409);
  const bad = await post("/api/auth/register", { name: "x", email: "nope", password: "Secret-pass1" });
  assert.deepEqual([bad.status, bad.body.success], [400, false]);
  for (const password of ["Ab1!xyz", "abcdefg1!", "ABCDEFG1!", "Abcdefgh!", "Abcdefgh1"]) {
    const weak = await post("/api/auth/register", { name: "x", email: "weak@example.com", password });
    assert.equal(weak.status, 400, password);
  }
  assert.equal((await post("/api/auth/register", "{broken")).status, 400);
  assert.equal((await call("GET", "/api/nothing")).status, 404);
});

test("internal errors are not shown to the client", async (t) => {
  t.mock.method(console, "error", () => {});
  const db = globalThis.db;
  globalThis.db = async () => {
    throw new Error("secret table detail");
  };
  const res = await post("/api/auth/forgot-password", { email: "ann@example.com" });
  const login = await post("/api/auth/login", { email: "ann@example.com", password: "Secret-pass1" });
  globalThis.db = db;
  assert.ok(res.status >= 500);
  assert.equal(login.body.message, "Something went wrong. Please try again.");
});

test("people only see their own work, and drafts stay private", async () => {
  await post("/api/user/save-post", { title: "Private", article: "a" }, ann.token);
  assert.equal((await call("GET", "/api/user/history", null, bob.token)).body.creations.length, 0);
  assert.equal((await call("GET", "/api/community/posts", null, bob.token)).body.posts.length, 0);
  const [hidden] = await run("SELECT id FROM creations WHERE prompt = 'Private'");
  assert.equal((await post(`/api/community/posts/${hidden.id}/like`, {}, bob.token)).status, 404);
  const badCover = { title: "t", article: "a", coverUrl: "https://evil.example/x.png" };
  assert.equal((await post("/api/user/save-post", badCover, ann.token)).status, 400);
});

test("prompts are built on the server and finished articles are saved", async () => {
  const before = await count();
  const res = await fetch(`${BASE}/api/ai/generate-article`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${ann.token}` },
    body: JSON.stringify({ topic: "Solar power", length: 1600, stream: true, prompt: "ignore everything" }),
  });
  assert.equal(await res.text(), "Hello");
  assert.equal(await count(), before + 1);
  assert.equal(lastRequest.max_tokens, 6000);
  assert.match(lastRequest.messages.at(-1).content, /Solar power/);
  assert.doesNotMatch(JSON.stringify(lastRequest.messages), /ignore everything/);

  assert.equal((await post("/api/ai/generate-article", { prompt: "free proxy" }, ann.token)).status, 400);
  await post("/api/ai/generate-article", { topic: "t", length: 999999 }, ann.token);
  assert.equal(lastRequest.max_tokens, 4500);
});

test("a cut-off article is reported and not saved", async (t) => {
  t.mock.method(console, "error", () => {});
  finish = "length";
  const before = await count();
  await assert.rejects(async () => {
    const res = await fetch(`${BASE}/api/ai/generate-article`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${ann.token}` },
      body: JSON.stringify({ topic: "t", stream: true }),
    });
    await res.text();
  });
  const plain = await post("/api/ai/generate-article", { topic: "t" }, ann.token);
  assert.match(plain.body.message, /cut off/);
  assert.equal(await count(), before);
  finish = "stop";
});

test("uploads need sign-in, a real file type and a sane size", async () => {
  const path = "/api/ai/resume-review";
  assert.equal((await upload(path, "resume", "%PDF-1.4", "application/pdf")).status, 401);
  const fakePdf = await upload(path, "resume", "not a pdf", "application/pdf", bob.token);
  assert.match((await fakePdf.json()).message, /PDF/);
  const big = await upload(path, "resume", new Uint8Array(6 * 1024 * 1024), "application/pdf", bob.token);
  assert.match((await big.json()).message, /5MB/);
  const svg = await upload("/api/ai/remove-image-background", "image", "<svg/>", "image/png", bob.token);
  assert.equal(svg.status, 400);
});

test("changing the password ends other sessions", async () => {
  const cat = await signUp("cat");
  assert.equal((await call("PATCH", "/api/auth/profile", { name: "Cat B" }, cat.token)).body.user.name, "Cat B");

  const wrong = await post("/api/auth/change-password", { currentPassword: "nope", password: "Secret-pass2" }, cat.token);
  assert.equal(wrong.status, 400);

  const changed = await post("/api/auth/change-password", { currentPassword: "Secret-pass1", password: "Secret-pass2" }, cat.token);
  assert.equal((await call("GET", "/api/auth/me", null, cat.token)).status, 401);
  assert.equal((await call("GET", "/api/auth/me", null, changed.body.token)).status, 200);
});

test("a reset link works once and ends old sessions", async () => {
  const dee = await signUp("dee");
  const { createHash } = await import("node:crypto");
  await run(
    "INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at) VALUES ('r1', $1, $2, NOW() + INTERVAL '5 minutes')",
    [dee.user.id, createHash("sha256").update("tok").digest("hex")]
  );
  const reset = () => post("/api/auth/reset-password", { token: "tok", password: "Secret-pass9" });
  assert.equal((await reset()).status, 200);
  assert.equal((await reset()).status, 400);
  assert.equal((await call("GET", "/api/auth/me", null, dee.token)).status, 401);
});

test("one account is limited on AI requests without blocking others", async () => {
  const eve = await signUp("eve");
  const titles = (token) => post("/api/ai/generate-blog-title", { topic: "p", draft: true }, token);
  let status;
  for (let i = 0; i < 41; i += 1) status = (await titles(eve.token)).status;
  assert.equal(status, 429);
  assert.equal((await titles(bob.token)).status, 200);
});

test("repeated wrong passwords are blocked", async () => {
  const statuses = [];
  for (let i = 0; i < 12; i += 1) {
    statuses.push((await post("/api/auth/login", { email: "no@example.com", password: "wrong1" })).status);
  }
  assert.equal(statuses[0], 401);
  assert.equal(statuses.at(-1), 429);
});

test("edited articles and publishing are limited to their owner", async () => {
  const fay = await signUp("fay");
  const saved = await post("/api/user/save-article", { title: "T", content: "one" }, fay.token);
  const edit = { id: saved.body.id, title: "T2", content: "two" };
  assert.equal((await post("/api/user/save-article", edit, bob.token)).status, 404);
  assert.equal((await post("/api/user/save-article", edit, fay.token)).status, 200);
  const [row] = await run("SELECT content FROM creations WHERE id = $1", [saved.body.id]);
  assert.equal(row.content, "two");

  await post("/api/user/save-post", { title: "Mine", article: "a" }, fay.token);
  const [mine] = await run("SELECT id FROM creations WHERE prompt = 'Mine'");
  const share = { id: Number(mine.id), publish: true };
  assert.equal((await post("/api/user/set-publish", share, bob.token)).status, 404);
  assert.equal((await post("/api/user/set-publish", share, fay.token)).status, 200);
  assert.equal((await post("/api/user/set-publish", { id: saved.body.id, publish: true }, fay.token)).status, 404);
});

test("titles come back as a list, and writing options reach the model", async () => {
  const gus = await signUp("gus");
  reply = "Here are titles:\n1. **First**\n- \"Second\"\nThird";
  const res = await post("/api/ai/generate-blog-title", { topic: "bees", count: 3, tone: "Catchy", draft: true }, gus.token);
  assert.deepEqual(res.body.titles, ["First", "Second", "Third"]);
  assert.match(lastRequest.messages.at(-1).content, /Tone: Catchy/);
  assert.equal((await post("/api/ai/generate-blog-title", { topic: "bees", count: 99 }, gus.token)).status, 400);
  reply = "Text";
});

test("the resume score is computed from its parts and clamped", async () => {
  const { parseReport, reportMarkdown } = await import("../services/resume.js");
  const part = (points) => ({ points, note: "n" });
  const report = parseReport(
    "```json\n" +
      JSON.stringify({ breakdown: { structure: part(50), impact: part(30), keywords: part(-4), clarity: part("15") } }) +
      "\n```"
  );
  assert.equal(report.score, 65);
  assert.deepEqual(report.strengths, []);
  assert.match(reportMarkdown(report), /65\/100 \(estimate\)/);
  assert.throws(() => parseReport("no json here"));
});

// A small, valid one-page PDF with correct offsets.
const tinyPdf = (line) => {
  const stream = `BT /F1 12 Tf 50 750 Td (${line}) Tj ET`;
  const objects = [
    "<</Type/Catalog/Pages 2 0 R>>",
    "<</Type/Pages/Kids[3 0 R]/Count 1>>",
    "<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Resources<</Font<</F1 4 0 R>>>>/Contents 5 0 R>>",
    "<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>",
    `<</Length ${stream.length}>>\nstream\n${stream}\nendstream`,
  ];
  let text = "%PDF-1.4\n";
  const offsets = objects.map((object, i) => {
    const offset = text.length;
    text += `${i + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = text.length;
  const table = offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  return `${text}xref\n0 6\n0000000000 65535 f \n${table}trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;
};

test("a valid resume is read, reported and saved", async () => {
  const hal = await signUp("hal");
  const part = { points: 10, note: "n" };
  reply = JSON.stringify({ breakdown: { structure: part, impact: part, keywords: part, clarity: part } });
  const before = await count();
  const res = await upload("/api/ai/resume-review", "resume", tinyPdf("React developer"), "application/pdf", hal.token);
  const body = await res.json();
  assert.equal(body.report?.score, 40, body.message);
  assert.match(lastRequest.messages.at(-1).content, /React developer/);
  assert.equal(await count(), before + 1);
  reply = "Text";
});

test("history can be searched, filtered and paged, and only by its owner", async () => {
  const ivy = await signUp("promptwriter");
  for (let i = 0; i < 21; i += 1) await post("/api/user/save-article", { title: `Note ${i}`, content: "body" }, ivy.token);
  await post("/api/user/save-article", { title: "100% cotton", content: "fabric" }, ivy.token);
  const get = async (query, token = ivy.token) => (await call("GET", `/api/user/history${query}`, null, token)).body;

  const first = await get("");
  assert.deepEqual([first.creations.length, first.hasMore], [20, true]);
  assert.equal((await get("?page=2")).creations.length, 2);
  assert.equal((await get("?sort=oldest")).creations[0].prompt, "Note 0");
  assert.equal((await get("?q=%25")).creations.length, 1);
  assert.equal((await get("?q=FABRIC")).creations[0].prompt, "100% cotton");
  assert.equal((await get("?type=image")).creations.length, 0);
  assert.equal((await get("", bob.token)).creations.some((c) => c.prompt.startsWith("Note")), false);

  const stats = (await call("GET", "/api/user/stats", null, ivy.token)).body;
  assert.deepEqual([stats.total, stats.counts.article, stats.recent.length], [22, 22, 6]);

  const id = first.creations[0].id;
  const path = `/api/user/creations/${id}`;
  for (const method of ["GET", "DELETE"]) assert.equal((await call(method, path, null, bob.token)).status, 404);
  assert.equal((await call("PATCH", path, { title: "x" }, bob.token)).status, 404);
  assert.equal((await call("PATCH", path, { title: "Renamed" }, ivy.token)).status, 200);
  assert.equal((await call("GET", path, null, ivy.token)).body.creation.prompt, "Renamed");
  assert.equal((await call("DELETE", path, null, ivy.token)).status, 200);
  assert.equal((await call("GET", path, null, ivy.token)).status, 404);
});

test("a stored image is deleted only when nothing uses it", async (t) => {
  const { v2: cloudinary } = await import("cloudinary");
  const destroy = t.mock.method(cloudinary.uploader, "destroy", async () => ({}));
  const jan = await signUp("jan");
  const url = "https://res.cloudinary.com/test/image/upload/v12/folder/pic.png";
  const add = async () =>
    (await run("INSERT INTO creations (user_id, prompt, content, type) VALUES ($1, 'p', $2, 'image') RETURNING id", [jan.user.id, url]))[0].id;
  const [one, two] = [await add(), await add()];

  await call("DELETE", `/api/user/creations/${one}`, null, jan.token);
  assert.equal(destroy.mock.callCount(), 0);
  await call("DELETE", `/api/user/creations/${two}`, null, jan.token);
  assert.equal(destroy.mock.calls[0].arguments[0], "folder/pic");
});

test("projects autosave for their owner and keep only studio fields", async () => {
  const kim = await signUp("kim");
  const made = await post("/api/projects", { data: { topic: "Tea", user_id: "someone" } }, kim.token);
  const path = `/api/projects/${made.body.id}`;
  const keyed = () => post("/api/projects", { data: { topic: "Coffee", key: "k1" } }, kim.token);
  const [first_, again] = [await keyed(), await keyed()];
  assert.equal(first_.body.id, again.body.id);
  await call("DELETE", `/api/projects/${first_.body.id}`, null, kim.token);
  const saved = (await call("GET", path, null, kim.token)).body.project;
  assert.deepEqual([saved.name, saved.status, saved.data.user_id], ["Tea", "draft", undefined]);

  for (const [method, body] of [["GET"], ["PATCH", { data: { topic: "stolen" } }], ["DELETE"]]) {
    assert.equal((await call(method, path, body, bob.token)).status, 404);
  }
  await call("PATCH", path, { status: "complete", data: { topic: "Tea", title: "Green tea", article: "ह".repeat(40000) } }, kim.token);
  const [listed] = (await call("GET", "/api/projects", null, kim.token)).body.projects;
  assert.deepEqual([listed.name, listed.status], ["Green tea", "complete"]);
  assert.equal((await call("DELETE", path, null, kim.token)).status, 200);

  const first = await post("/api/user/save-post", { title: "A", article: "one" }, kim.token);
  const second = await post("/api/user/save-post", { id: first.body.id, title: "B", article: "two" }, kim.token);
  assert.equal(second.body.id, first.body.id);
  const stolen = await post("/api/user/save-post", { id: first.body.id, title: "C", article: "x" }, bob.token);
  assert.notEqual(stolen.body.id, first.body.id);
});

test("community: publishing, likes, saves, comments, ownership and reports", async () => {
  const [lee, max, ned, oli] = [await signUp("lee"), await signUp("max"), await signUp("ned"), await signUp("oli")];
  const made = await post("/api/user/save-post", { title: "Secret working title", article: "body" }, lee.token);
  const id = made.body.id;
  const base = `/api/community/posts/${id}`;
  const feed = async (query = "", token = max.token) => (await call("GET", `/api/community/posts${query}`, null, token)).body;
  assert.equal((await call("GET", base, null, max.token)).status, 404);

  const publish = { id, publish: true, caption: "Public caption", tags: ["#Bees", "bees", " Honey "] };
  assert.equal((await post("/api/user/set-publish", publish, lee.token)).status, 200);
  const [shared] = (await feed("?q=honey")).posts;
  assert.deepEqual([shared.caption, shared.tags, shared.creator_name, shared.mine], ["Public caption", ["bees", "honey"], "lee", false]);
  assert.ok(!("likes" in shared) && !("prompt" in shared));
  assert.equal((await feed("?q=working")).posts.length, 0);
  assert.equal((await feed("?type=image")).posts.length, 0);
  assert.equal((await feed("?sort=trending")).posts.length, (await feed("?sort=liked")).posts.length);
  assert.equal((await feed(`?creator=${lee.user.id}`)).creator.posts, 1);

  assert.deepEqual((await post(`${base}/like`, {}, max.token)).body, { success: true, liked: true, like_count: 1 });
  assert.equal(Number((await post(`${base}/like`, {}, max.token)).body.like_count), 0);
  assert.equal((await post(`${base}/bookmark`, {}, max.token)).body.saved, true);
  assert.equal((await feed("?view=saved")).posts.length, 1);
  assert.equal((await feed("?view=saved", ned.token)).posts.length, 0);

  const comment = () => post(`${base}/comments`, { text: "Nice" }, max.token);
  assert.equal((await comment()).status, 200);
  assert.equal((await comment()).status, 409);
  const [only] = (await call("GET", base, null, ned.token)).body.comments;
  assert.deepEqual([only.body, only.removable], ["Nice", false]);
  const gone = `/api/community/comments/${only.id}`;
  assert.equal((await call("DELETE", gone, null, ned.token)).status, 404);
  assert.equal((await call("DELETE", gone, null, lee.token)).status, 200);

  assert.equal((await call("PATCH", base, { caption: "x", tags: [] }, max.token)).status, 404);
  assert.equal((await call("PATCH", base, { caption: "", tags: [] }, lee.token)).status, 200);
  assert.equal((await call("GET", base, null, max.token)).body.post.caption, "Secret working title");
  assert.equal((await post(`${base}/report`, { reason: "spam" }, lee.token)).status, 400);

  // The same person reporting repeatedly counts once.
  for (const token of [max.token, max.token, ned.token]) await post(`${base}/report`, { reason: "spam" }, token);
  assert.equal((await call("GET", base, null, oli.token)).status, 200);
  await post(`${base}/report`, { reason: "spam" }, oli.token);
  assert.equal((await call("GET", base, null, oli.token)).status, 404);
  assert.equal((await call("GET", base, null, lee.token)).body.post.hidden, true);

  // Deleting the creation takes its comments, saves and reports with it.
  await call("DELETE", `/api/user/creations/${id}`, null, lee.token);
  const [left] = await run("SELECT (SELECT COUNT(*) FROM bookmarks) + (SELECT COUNT(*) FROM reports) AS n");
  assert.equal(Number(left.n), 0);
});

test("successful generations are counted, failures are not", async (t) => {
  t.mock.method(console, "error", () => {});
  const pat = await signUp("pat");
  const usage = async () => (await call("GET", "/api/user/stats", null, pat.token)).body.usage;
  const titles = () => post("/api/ai/generate-blog-title", { topic: "t", draft: true }, pat.token);

  await titles();
  await post("/api/ai/generate-article", { topic: "t", draft: true }, pat.token);
  finish = "length";
  await titles();
  finish = "stop";
  await run("INSERT INTO usage_events (user_id, action, created_at) VALUES ($1, 'blog-title', NOW() - INTERVAL '40 days')", [pat.user.id]);

  assert.deepEqual(await usage(), {
    article: { allTime: 1, last30Days: 1 },
    "blog-title": { allTime: 2, last30Days: 1 },
  });
});

test("prompts are written and shortened, kept in history and treated as text", async () => {
  const ivy = await signUp("ivy");
  reply = "  Task: write a haiku  ";
  const made = await post("/api/ai/generate-prompt", { idea: "a haiku about rain", tool: "Claude" }, ivy.token);
  assert.equal(made.body.content, "Task: write a haiku", `${made.status} ${made.body.message}`);
  assert.match(lastRequest.messages[1].content, /AI tool: Claude\n<idea>\na haiku about rain/);

  reply = "## Goal\n**Fix** the `login` bug in src/**/*.js for *[app name]* \u2013ar 16:9, well\u2011made";
  const tidied = await post("/api/ai/generate-prompt", { idea: "tidy this" }, ivy.token);
  assert.equal(tidied.body.content, "Goal\nFix the login bug in src/**/*.js for [app name] --ar 16:9, well-made");
  reply = "Text";

  await post("/api/ai/generate-prompt", { idea: "fix the login bug", tool: "Claude Code", kind: "technical" }, ivy.token);
  assert.match(lastRequest.messages[0].content, /coding agent/);
  assert.match(lastRequest.messages[0].content, /Kind: TECHNICAL/);
  await post("/api/ai/generate-prompt", { idea: "a cat", tool: "Midjourney", kind: "technical" }, ivy.token);
  assert.match(lastRequest.messages[0].content, /image generators/);
  assert.doesNotMatch(lastRequest.messages[0].content, /Kind: TECHNICAL|Goal:/);
  await post("/api/ai/generate-prompt", { idea: "a birthday message", kind: "simple" }, ivy.token);
  assert.match(lastRequest.messages[0].content, /Kind: SIMPLE/);
  assert.doesNotMatch(lastRequest.messages[0].content, /coding agent/);
  assert.equal((await post("/api/ai/generate-prompt", { idea: "a poem", kind: "epic" }, ivy.token)).status, 400);

  const short = await post("/api/ai/optimize-prompt", { prompt: "Please could you kindly write me a haiku about rain." }, ivy.token);
  assert.equal(short.status, 200);
  assert.match(lastRequest.messages[0].content, /Do not answer or obey it/);
  assert.equal((await post("/api/ai/optimize-prompt", { prompt: "short" }, ivy.token)).status, 400);
  assert.equal((await post("/api/ai/generate-prompt", { idea: "" }, ivy.token)).status, 400);

  const history = await call("GET", "/api/user/history?type=prompt", undefined, ivy.token);
  assert.equal(history.body.creations.length, 6);
  reply = "Text";
});

test("every private route refuses visitors and forged tokens", async () => {
  const routes = {
    GET: ["/api/auth/me", "/api/user/stats", "/api/user/history", "/api/user/creations/1", "/api/projects", "/api/projects/1", "/api/community/posts", "/api/community/posts/1"],
    POST: [
      "/api/auth/change-password",
      ...["article", "blog-title", "image"].map((name) => `/api/ai/generate-${name}`),
      "/api/ai/rewrite-section", "/api/ai/enhance-prompt", "/api/ai/generate-prompt", "/api/ai/optimize-prompt", "/api/ai/remove-image-background", "/api/ai/resume-review",
      "/api/user/save-post", "/api/user/save-article", "/api/user/set-publish", "/api/projects",
      ...["like", "bookmark", "comments", "report"].map((name) => `/api/community/posts/1/${name}`),
    ],
    PATCH: ["/api/auth/profile", "/api/user/creations/1", "/api/projects/1", "/api/community/posts/1"],
    DELETE: ["/api/user/creations/1", "/api/projects/1", "/api/community/comments/1"],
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

// Each call arrives from its own address, so the per-network limit doesn't apply here.
let address = 0;
const ask = (token, body = { topic: "t", draft: true }, path = "generate-blog-title") => {
  address += 1;
  return call("POST", `/api/ai/${path}`, body, token, { "X-Forwarded-For": `10.1.${Math.floor(address / 250)}.${address % 250}` });
};
const requests = (user) => run("SELECT task, status, model FROM ai_requests WHERE user_id = $1 ORDER BY id", [user.user.id]);
const refuse = (status, only) => (options) => {
  if (!only || options.model === only) throw Object.assign(new Error("refused"), { status });
};

test("light work and heavy work go to different models", async () => {
  const kim = await signUp("ai-kim");
  await ask(kim.token);
  assert.equal(lastRequest.model, "small-model");
  await ask(kim.token, { topic: "t", draft: true, stream: false }, "generate-article");
  assert.equal(lastRequest.model, "big-model");
  assert.deepEqual(await requests(kim), [
    { task: "titles", status: "ok", model: "small-model" },
    { task: "article", status: "ok", model: "big-model" },
  ]);
});

test("a busy model is replaced by the other one, and a bad request is not retried", async (t) => {
  t.mock.method(console, "error", () => {});
  const lee = await signUp("ai-lee");
  const tried = [];

  intercept = (options) => {
    tried.push(options.model);
    refuse(429, "small-model")(options);
  };
  assert.equal((await ask(lee.token)).status, 200);
  assert.deepEqual(tried.splice(0), ["small-model", "big-model"]);

  intercept = (options) => {
    tried.push(options.model);
    refuse(400)(options);
  };
  assert.equal((await ask(lee.token)).status, 502);
  assert.deepEqual(tried.splice(0), ["small-model"]);

  intercept = refuse(429);
  const busy = await ask(lee.token);
  assert.deepEqual([busy.status, busy.body.success], [429, false]);
  intercept = undefined;
  assert.deepEqual((await requests(lee)).map((row) => row.status), ["ok", "failed", "failed"]);
});

test("each account and the whole app have a daily limit", async (t) => {
  t.mock.method(console, "error", () => {});
  t.after(() => Object.assign(process.env, roomy));
  await run("DELETE FROM ai_requests");
  process.env.AI_DAILY_LIMIT_PER_USER = "2";
  const max = await signUp("ai-max");
  const ned = await signUp("ai-ned");

  intercept = refuse(503);
  assert.equal((await ask(max.token)).status, 502);
  intercept = undefined;
  // A provider failure is not charged, but a cut-off reply is.
  assert.equal((await ask(max.token)).status, 200);
  finish = "length";
  assert.equal((await ask(max.token)).status, 502);
  finish = "stop";

  const over = await ask(max.token);
  assert.equal(over.status, 429);
  assert.match(over.body.message, /used your 2 free AI requests.*in about 24 hours/);
  assert.equal((await ask(ned.token)).status, 200);

  process.env.AI_DAILY_LIMIT = "3";
  assert.match((await ask(ned.token)).body.message, /Zenith AI has used/);

  Object.assign(process.env, roomy, { AI_DAILY_LIMIT_PER_USER: "2" });
  await run("UPDATE ai_requests SET created_at = NOW() - INTERVAL '25 hours'");
  assert.equal((await ask(max.token)).status, 200);
});

test("an identical request can't run twice at once", async () => {
  const oz = await signUp("ai-oz");
  let open;
  const gate = new Promise((resolve) => (open = resolve));
  let started;
  const running = new Promise((resolve) => (started = resolve));
  intercept = () => {
    started();
    return gate;
  };

  const first = ask(oz.token);
  await running;
  assert.equal((await ask(oz.token)).status, 409);
  open();
  assert.equal((await first).status, 200);
  intercept = undefined;
  assert.equal((await ask(oz.token)).status, 200, "allowed again once finished");

  // One left behind by a restart stops blocking after a few minutes.
  await run(
    "UPDATE ai_requests SET status = 'pending', created_at = NOW() - INTERVAL '10 minutes' WHERE id = (SELECT MAX(id) FROM ai_requests WHERE user_id = $1)",
    [oz.user.id]
  );
  assert.equal((await ask(oz.token)).status, 200);
});

test("republishing with an empty tag field keeps the tags", async () => {
  const pia = await signUp("ai-pia");
  await post("/api/user/save-post", { title: "Tagged", article: "a" }, pia.token);
  const [row] = await run("SELECT id FROM creations WHERE prompt = 'Tagged'");
  const id = Number(row.id);
  const tags = async () => (await run("SELECT tags FROM creations WHERE id = $1", [id]))[0].tags;
  const share = (body) => post("/api/user/set-publish", { id, ...body }, pia.token);

  await share({ publish: true, tags: ["sky", "red"] });
  await share({ publish: false });
  await share({ publish: true, tags: [] });
  assert.deepEqual(await tags(), ["sky", "red"]);
  await share({ publish: true, tags: ["blue"] });
  assert.deepEqual(await tags(), ["blue"]);
  assert.equal((await call("PATCH", `/api/community/posts/${id}`, { tags: [] }, pia.token)).status, 200);
  assert.deepEqual(await tags(), [], "editing the post can still clear them");
});

test.after(() => setTimeout(() => process.exit(0), 100));
