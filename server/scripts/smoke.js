// Read-only checks of a running API, for after a deploy:  npm run smoke -- https://your-api
const base = (process.argv[2] || "http://localhost:3000").replace(/\/+$/, "");

const checks = [
  ["server is up", "/", (res) => res.status === 200],
  ["sign-in is required", "/api/auth/me", (res) => res.status === 401],
  ["community is private", "/api/community/posts", (res) => res.status === 401],
  ["projects are private", "/api/projects", (res) => res.status === 401],
  ["documents are private", "/api/documents", (res) => res.status === 401],
  ["workspace is private", "/api/workspace/items", (res) => res.status === 401],
  ["unknown routes are 404", "/api/nope", (res) => res.status === 404],
  ["security headers are set", "/", (res) => res.headers.get("x-content-type-options") === "nosniff"],
  ["framework is not advertised", "/", (res) => !res.headers.has("x-powered-by")],
  ["other sites are not allowed", "/", (res) => !res.headers.has("access-control-allow-origin"), { Origin: "https://example.com" }],
];

console.log(`Checking ${base}`);
let failed = 0;
for (const [name, path, passes, headers] of checks) {
  let ok = false;
  try {
    // A sleeping free-tier server can take a minute to wake.
    ok = passes(await fetch(base + path, { headers, signal: AbortSignal.timeout(90_000) }));
  } catch (error) {
    console.log(`  ${error.message}`);
  }
  if (!ok) failed += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}`);
}
process.exitCode = failed ? 1 : 0;
