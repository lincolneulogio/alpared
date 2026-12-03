/**
 * Aplica cada migración de Drizzle en su propia transacción.
 * PostgreSQL no permite usar un valor nuevo de un enum hasta que se confirme
 * la transacción que lo agregó. drizzle-kit envuelve todas las pendientes
 * en una sola transacción y por eso falla en una base vacía.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import postgres from "postgres";

const isProd = process.argv.includes("--prod");

// En Vercel (build) DATABASE_URL ya está en el entorno.
// Solo cargamos el archivo .env si la variable no viene del entorno del sistema.
const envFile = process.env.ENV_FILE || (isProd ? ".env.production" : ".env.local");
if (!process.env.DATABASE_URL) {
  if (fs.existsSync(envFile)) {
    dotenv.config({ path: envFile });
  } else {
    dotenv.config();
  }
}

// Con la integración de Neon en Vercel existe también la URL directa (sin pooler),
// preferible para DDL. Si no está, la URL con pooler también funciona.
const databaseUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error(
    process.env.VERCEL
      ? "Falta DATABASE_URL en las variables de entorno de Vercel para este entorno (Production/Preview)."
      : `Falta DATABASE_URL en ${envFile} o en las variables de entorno.`,
  );
  process.exit(1);
}

const migrationsFolder = path.resolve("drizzle");
const journal = JSON.parse(fs.readFileSync(path.join(migrationsFolder, "meta", "_journal.json"), "utf8"));

const migrations = journal.entries.map((entry) => {
  const filePath = path.join(migrationsFolder, `${entry.tag}.sql`);
  const query = fs.readFileSync(filePath, "utf8");
  return {
    tag: entry.tag,
    folderMillis: entry.when,
    hash: crypto.createHash("sha256").update(query).digest("hex"),
    statements: query
      .split("--> statement-breakpoint")
      .map((statement) => statement.trim())
      .filter((statement) => statement.length > 0),
  };
});

const sql = postgres(databaseUrl, { max: 1, onnotice: () => {} });

try {
  await sql`CREATE SCHEMA IF NOT EXISTS "drizzle"`;
  await sql`
    CREATE TABLE IF NOT EXISTS "drizzle"."__drizzle_migrations" (
      id SERIAL PRIMARY KEY,
      hash text NOT NULL,
      created_at bigint
    )
  `;

  const [lastMigration] = await sql`
    select created_at
    from "drizzle"."__drizzle_migrations"
    order by created_at desc
    limit 1
  `;
  const lastCreatedAt = lastMigration ? Number(lastMigration.created_at) : 0;
  let applied = 0;

  for (const migration of migrations) {
    if (migration.folderMillis <= lastCreatedAt) continue;

    await sql.begin(async (tx) => {
      for (const statement of migration.statements) {
        await tx.unsafe(statement);
      }
      await tx`
        insert into "drizzle"."__drizzle_migrations" ("hash", "created_at")
        values (${migration.hash}, ${migration.folderMillis})
      `;
    });

    applied += 1;
    console.log(`aplicada ${migration.tag}`);
  }

  console.log(applied === 0 ? "La base ya estaba al día." : `${applied} migraciones aplicadas.`);
} finally {
  await sql.end();
}
