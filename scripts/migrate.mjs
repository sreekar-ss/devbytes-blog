/**
 * Updates the live database before a production build on Vercel. Does nothing
 * anywhere else, so previews and local builds never change it.
 *
 * If it fails, the build stops and the current site stays up. Migrations must
 * therefore keep working with the code that is already live: add, don't remove.
 */
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";

if (process.env.VERCEL_ENV !== "production") {
  console.log("Not a production build: database left alone.");
  process.exit(0);
}

const client = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

const hasTable = async (name) =>
  (
    await client.execute({
      sql: "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?",
      args: [name],
    })
  ).rows.length > 0;

// The first two migrations may have been applied without being recorded (for
// example with `drizzle-kit push`). Record those, so they are not run again.
await client.execute(
  "CREATE TABLE IF NOT EXISTS __drizzle_migrations (id INTEGER PRIMARY KEY, hash text NOT NULL, created_at numeric)"
);
const { entries } = JSON.parse(readFileSync("drizzle/meta/_journal.json", "utf8"));
const firstTables = ["posts", "reading_sessions"];
for (const [i, table] of firstTables.entries()) {
  const { tag, when } = entries[i];
  const recorded = await client.execute({
    sql: "SELECT 1 FROM __drizzle_migrations WHERE created_at >= ?",
    args: [when],
  });
  if (recorded.rows.length > 0 || !(await hasTable(table))) continue;
  const hash = createHash("sha256")
    .update(readFileSync(`drizzle/${tag}.sql`, "utf8"))
    .digest("hex");
  await client.execute({
    sql: "INSERT INTO __drizzle_migrations (hash, created_at) VALUES (?, ?)",
    args: [hash, when],
  });
  console.log(`Recorded ${tag} as already applied.`);
}

await migrate(drizzle(client), { migrationsFolder: "drizzle" });
console.log("Database is up to date.");
client.close();
