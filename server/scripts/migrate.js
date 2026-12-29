import "dotenv/config";
import { neon } from "@neondatabase/serverless";
import { migrate } from "../utils/migrate.js";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);
console.log(`Migrating database at ${new URL(process.env.DATABASE_URL).host}`);
const applied = await migrate((statement) => sql.query(statement));
console.log(applied.length ? `Applied: ${applied.join(", ")}` : "Already up to date");
