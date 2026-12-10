/**
 * Base de datos Postgres en memoria (PGlite) para tests de integración.
 * Aplica las migraciones reales de `drizzle/` en orden, igual que
 * `scripts/db/migrate.mjs`, así los tests ejercitan el esquema de producción.
 * Uso: `vi.mock("@/lib/db", async () => ({ db: await createIntegrationDb() }))`.
 */
import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";

const MIGRATIONS_DIR = path.resolve(__dirname, "../../drizzle");

interface JournalEntry {
  tag: string;
}

function migrationStatements(): string[] {
  const journal = JSON.parse(fs.readFileSync(path.join(MIGRATIONS_DIR, "meta", "_journal.json"), "utf8")) as { entries: JournalEntry[] };
  return journal.entries.flatMap(({ tag }) =>
    fs.readFileSync(path.join(MIGRATIONS_DIR, `${tag}.sql`), "utf8")
      .split("--> statement-breakpoint")
      .map((statement) => statement.trim())
      .filter((statement) => statement.length > 0),
  );
}

export async function createIntegrationDb() {
  const client = new PGlite();
  for (const statement of migrationStatements()) {
    await client.exec(statement);
  }
  return drizzle(client);
}
