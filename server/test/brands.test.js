// Brand kits on the real server and an in-memory Postgres; only the AI model is fake.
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

const PORT = 3992;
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
let reply = JSON.stringify({ names: ["**Rainkeep**", "Rainkeep", "Dropwise", 4], taglines: ["Every drop"], description: "Barrels.", audience: "Gardeners.", personality: ["Calm"], voiceDo: ["Be plain"] });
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
const make = (token, key, extra) => call("POST", "/api/brands", { key, ...extra }, token);
const open = async (token, id) => (await call("GET", `/api/brands/${id}`, undefined, token)).body.brand.data;

test("a brief becomes a kit, once per press", async () => {
  const id = (await make(ann, "press-0001", { brief: "Rain barrels" })).body.id;
  assert.equal((await make(ann, "press-0001", { brief: "Rain barrels" })).body.id, id);
  assert.equal(asked.length, 1);
  const data = await open(ann, id);
  assert.deepEqual([data.name, data.names, data.tagline, data.voiceDont], ["Rainkeep", ["Rainkeep", "Dropwise"], "Every drop", []]);
  assert.match(data.color, /^#[0-9a-f]{6}$/);
});

test("a blank kit uses no AI and an unusable reply saves nothing", async () => {
  const before = asked.length;
  assert.equal((await make(ann, "blank-0001")).status, 200);
  assert.equal(asked.length, before);
  reply = "No.";
  assert.equal((await make(ann, "press-0002", { brief: "Tea" })).status, 502);
  assert.equal((await call("GET", "/api/brands", undefined, ann)).body.brands.length, 2);
});

test("edits are checked and kits are private", async () => {
  const id = (await make(ann, "blank-0002")).body.id;
  const data = await open(ann, id);
  const save = (token, value) => call("PATCH", `/api/brands/${id}`, value, token);
  assert.equal((await save(ann, { ...data, name: "Kettle", color: "#112233" })).status, 200);
  assert.equal((await save(ann, { ...data, color: "red;}" })).status, 400);
  assert.equal((await save(ann, { ...data, name: " " })).status, 400);
  assert.equal((await save(bob, data)).status, 404);
  assert.equal((await call("GET", `/api/brands/${id}`, undefined, bob)).status, 404);
  assert.equal((await call("DELETE", `/api/brands/${id}`, undefined, bob)).status, 404);
  assert.deepEqual((await call("GET", "/api/brands", undefined, bob)).body.brands, []);
  assert.equal((await call("DELETE", `/api/brands/${id}`, undefined, ann)).status, 200);
});

test.after(() => setTimeout(() => process.exit(0), 100));
