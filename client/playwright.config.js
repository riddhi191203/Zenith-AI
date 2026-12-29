import { defineConfig } from "@playwright/test";

// Own ports, so a development session is never reused or disturbed.
export default defineConfig({
  testDir: "./e2e",
  // The tests share one in-memory database and its rate limits.
  workers: 1,
  timeout: 45_000,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: "http://localhost:5175", trace: "retain-on-failure" },
  webServer: [
    {
      command: "node test/e2e/server.js",
      cwd: "../server",
      url: "http://localhost:3997/",
      reuseExistingServer: false,
    },
    {
      command: "npx vite --port 5175 --strictPort",
      url: "http://localhost:5175/",
      env: { VITE_API_URL: "http://localhost:3997" },
      reuseExistingServer: false,
    },
  ],
});
