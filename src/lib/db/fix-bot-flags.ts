/**
 * One-off repair. Until Dec 2026, every view shorter than 100 seconds was saved as
 * a bot. This re-checks those rows by user agent alone. It changes nothing unless
 * it is run with --apply.
 *
 *   npx tsx --env-file=.env.local src/lib/db/fix-bot-flags.ts [--apply]
 */
import { and, eq, gte, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { isBotUserAgent } from "../analytics/bot-detection";
import { readingSessions } from "./schema";

async function main() {
  const db = drizzle({
    connection: {
      url: process.env.TURSO_DATABASE_URL!,
      authToken: process.env.TURSO_AUTH_TOKEN,
    },
  });

  const flagged = await db
    .select({ id: readingSessions.id, userAgent: readingSessions.userAgent })
    .from(readingSessions)
    .where(and(eq(readingSessions.isBot, true), gte(readingSessions.timeSpent, 1)));
  const people = flagged
    .filter((row) => !isBotUserAgent(row.userAgent))
    .map((row) => row.id);

  console.log(`${people.length} of ${flagged.length} bot views look like people.`);
  if (!process.argv.includes("--apply")) {
    console.log("Nothing changed. Run again with --apply to fix them.");
    return;
  }
  for (let i = 0; i < people.length; i += 500) {
    await db
      .update(readingSessions)
      .set({ isBot: false })
      .where(inArray(readingSessions.id, people.slice(i, i + 500)));
  }
  console.log("Fixed.");
}

main();
