// Workflows on the real server and an in-memory Postgres; only the AI model and Cloudinary are fake.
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

const PORT = 3988;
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

let intercept;
const asked = [];
globalThis.ai = async (options) => {
  const system = options.messages[0].content;
  asked.push(options);
  await intercept?.(options);
  let content = "# Water saving\n\n## Introduction\n\nCatch the rain.";
  if (system.includes("blog titles")) content = "First title\nSecond title";
  if (system.includes("social media captions")) content = JSON.stringify({ captions: ["One #a", "Two #b"] });
  return { choices: [{ finish_reason: "stop", message: { content } }] };
};

const { v2: cloudinary } = await import("cloudinary");
let uploads = 0;
const destroyed = [];
cloudinary.uploader.upload = async () => ({ secure_url: `https://res.cloudinary.com/test/image/upload/v1/pic-${(uploads += 1)}.png` });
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

// The brief's example: topic, article, titles, captions, image, export.
const steps = [
  { id: "a", type: "article", from: "input" },
  { id: "t", type: "titles", from: "a" },
  { id: "c", type: "captions", from: "a", config: { platform: "X", count: 2 } },
  { id: "i", type: "image", from: "t" },
  { id: "e", type: "export" },
];
const create = async (token, body = { name: "Post pack", steps }) => call("POST", "/api/workflows", body, token);
const start = async (token, workflow, key = `key-${Math.random().toString(36).slice(2, 12)}`) =>
  (await call("POST", `/api/workflows/${workflow}/runs`, { input: "Rain barrels", key }, token)).body.id;
const step = (token, id, position) => call("POST", `/api/workflows/runs/${id}/steps/${position}/run`, undefined, token);
const read = async (token, id) => (await call("GET", `/api/workflows/runs/${id}`, undefined, token)).body.run;
const statuses = async (id) => (await read(ann, id)).steps.map((item) => item.status);

test("invalid chains are refused before anything runs", async () => {
  const bad = async (list, message) => {
    const res = await create(ann, { name: "x", steps: list });
    assert.equal(res.status, 400);
    assert.match(res.body.message, message);
  };
  await bad([], /1 to 8/);
  await bad(Array.from({ length: 9 }, (_, i) => ({ id: `s${i}`, type: "titles" })), /1 to 8/);
  await bad([{ id: "a", type: "article", from: "t" }, { id: "t", type: "titles" }], /earlier step/);
  await bad([{ id: "a", type: "article", from: "a" }], /earlier step/);
  await bad([{ id: "i", type: "image" }, { id: "c", type: "captions", from: "i" }], /can't use/);
  await bad([{ id: "e", type: "export" }, { id: "t", type: "titles" }], /last step/);
  await bad([{ id: "t", type: "titles" }, { id: "t", type: "titles" }], /own id/);
  await bad([{ id: "t", type: "titles", config: { count: 99 } }], /isn't allowed/);
});

test("a full run passes each output to the next step and exports them", async () => {
  const workflow = (await create(ann)).body.id;
  const id = await start(ann, workflow);
  assert.match((await step(ann, id, 1)).body.message, /Run step 1 first/);
  for (let position = 0; position < steps.length; position += 1) {
    const res = await step(ann, id, position);
    assert.equal(res.status, 200, `${position}: ${res.body.message}`);
  }

  const done = await read(ann, id);
  assert.deepEqual(done.steps.map((item) => item.status), Array(5).fill("done"));
  assert.equal(done.steps[0].output.title, "Water saving");
  assert.deepEqual(done.steps[2].output, { items: ["One #a", "Two #b"], platform: "X" });
  assert.match(asked.find((o) => o.messages[0].content.includes("captions")).messages[1].content, /Catch the rain/);
  const text = done.steps[4].output.text;
  for (const part of ["# Rain barrels", "Catch the rain", "First title", "X captions", "![Rain barrels]"]) assert.ok(text.includes(part), part);

  const history = (await call("GET", `/api/workflows/${workflow}/runs`, undefined, ann)).body.runs;
  assert.deepEqual([history[0].total, history[0].done, history[0].failed], [5, 5, 0]);
});

test("a failed step can be retried, and the others still run", async (t) => {
  t.mock.method(console, "error", () => {});
  const workflow = (await create(ann)).body.id;
  const id = await start(ann, workflow);
  await step(ann, id, 0);

  intercept = (options) => {
    if (options.messages[0].content.includes("captions")) throw Object.assign(new Error("no"), { status: 400 });
  };
  await step(ann, id, 1);
  assert.equal((await step(ann, id, 2)).status, 502);
  await step(ann, id, 3);
  assert.deepEqual(await statuses(id), ["done", "done", "failed", "done", "pending"]);
  assert.match((await read(ann, id)).steps[2].error, /didn't respond/);

  const partial = await step(ann, id, 4);
  assert.doesNotMatch(partial.body.output.text, /captions/);

  intercept = undefined;
  assert.equal((await step(ann, id, 2)).status, 200);
  assert.deepEqual(await statuses(id), Array(5).fill("done"));
});

test("the same run or step can't be started twice", async () => {
  const workflow = (await create(ann, { name: "one", steps: [{ id: "t", type: "titles" }] })).body.id;
  const first = await start(ann, workflow, "same-key-123");
  assert.equal(await start(ann, workflow, "same-key-123"), first);

  let open;
  const gate = new Promise((resolve) => (open = resolve));
  let started;
  const running = new Promise((resolve) => (started = resolve));
  intercept = () => {
    started();
    return gate;
  };
  const slow = step(ann, first, 0);
  await running;
  assert.equal((await step(ann, first, 0)).status, 409);
  open();
  assert.equal((await slow).status, 200);
  intercept = undefined;
});

test("outputs can be edited, and later steps use the edit", async () => {
  const workflow = (await create(ann)).body.id;
  const id = await start(ann, workflow);
  await step(ann, id, 0);
  const edit = (position, output) => call("PATCH", `/api/workflows/runs/${id}/steps/${position}`, { output }, ann);

  assert.equal((await edit(0, { title: "My heading", text: "My words." })).status, 200);
  assert.equal((await edit(0, { title: "", text: "x" })).status, 400);
  assert.equal((await edit(1, { items: ["a"] })).status, 400, "not run yet");
  await step(ann, id, 2);
  assert.match(asked.at(-1).messages[1].content, /My words\./);
  assert.equal((await read(ann, id)).steps[0].edited, true);
});

test("editing or duplicating a workflow leaves past runs alone", async () => {
  const workflow = (await create(ann)).body.id;
  const id = await start(ann, workflow);
  await call("PATCH", `/api/workflows/${workflow}`, { name: "Renamed", steps: [{ id: "t", type: "titles" }] }, ann);
  assert.equal((await read(ann, id)).steps.length, 5);

  const copy = (await call("POST", `/api/workflows/${workflow}/duplicate`, undefined, ann)).body.id;
  assert.equal((await call("GET", `/api/workflows/${copy}`, undefined, ann)).body.workflow.name, "Renamed (copy)");
});

test("no one else can see or change a workflow or its runs", async () => {
  const workflow = (await create(ann)).body.id;
  const id = await start(ann, workflow);
  await step(ann, id, 0);
  const attempts = [
    ["GET", `/api/workflows/${workflow}`],
    ["PATCH", `/api/workflows/${workflow}`, { name: "x", steps }],
    ["DELETE", `/api/workflows/${workflow}`],
    ["POST", `/api/workflows/${workflow}/duplicate`],
    ["GET", `/api/workflows/${workflow}/runs`],
    ["POST", `/api/workflows/${workflow}/runs`, { input: "x", key: "bobs-key-1" }],
    ["GET", `/api/workflows/runs/${id}`],
    ["DELETE", `/api/workflows/runs/${id}`],
    ["POST", `/api/workflows/runs/${id}/steps/1/run`],
    ["PATCH", `/api/workflows/runs/${id}/steps/0`, { output: { title: "x", text: "y" } }],
  ];
  for (const [method, path, body] of attempts) {
    assert.equal((await call(method, path, body, bob)).status, 404, `${method} ${path}`);
    assert.equal((await call(method, path, body)).status, 401, `${method} ${path}`);
  }
  assert.deepEqual((await call("GET", "/api/workflows", undefined, bob)).body.workflows, []);
});

test("deleting removes runs, and images nothing else uses", async () => {
  const workflow = (await create(ann, { name: "pic", steps: [{ id: "i", type: "image" }] })).body.id;
  const kept = await start(ann, workflow);
  const gone = await start(ann, workflow);
  await step(ann, kept, 0);
  await step(ann, gone, 0);
  const image = (await read(ann, gone)).steps[0].output;

  destroyed.length = 0;
  assert.equal((await call("DELETE", `/api/workflows/runs/${gone}`, undefined, ann)).status, 200);
  assert.deepEqual(destroyed, [], "still in the library");
  await call("DELETE", `/api/user/creations/${image.creationId}`, undefined, ann);
  assert.equal(destroyed.length, 1);

  await call("DELETE", `/api/workflows/${workflow}`, undefined, ann);
  assert.equal((await call("GET", `/api/workflows/runs/${kept}`, undefined, ann)).status, 404);
  const [left] = await run("SELECT COUNT(*) AS n FROM workflow_run_steps WHERE run_id IN ($1, $2)", [kept, gone]);
  assert.equal(Number(left.n), 0);
});

test.after(() => setTimeout(() => process.exit(0), 100));
