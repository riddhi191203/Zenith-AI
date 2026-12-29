import { readdir, readFile } from "node:fs/promises";

const folder = new URL("../migrations/", import.meta.url);

// `run` executes one SQL statement and returns its rows.
export const migrate = async (run) => {
  await run("CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ DEFAULT NOW())");
  const done = new Set((await run("SELECT name FROM schema_migrations")).map((row) => row.name));
  const applied = [];

  for (const name of (await readdir(folder)).filter((file) => file.endsWith(".sql")).sort()) {
    if (done.has(name)) continue;

    const text = (await readFile(new URL(name, folder), "utf8")).replace(/^\s*--.*$/gm, "");
    for (const statement of text.split(";").map((part) => part.trim()).filter(Boolean)) {
      await run(statement);
    }
    await run(`INSERT INTO schema_migrations (name) VALUES ('${name.replace(/'/g, "''")}') ON CONFLICT DO NOTHING`);
    applied.push(name);
  }

  return applied;
};
