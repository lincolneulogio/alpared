/**
 * Lleva a la base de datos los textos de presentación de lib/site/presentation-copy.json
 * (inicio, Nosotros, términos, privacidad, anuncio, nombre de la tienda y FAQ).
 *
 * Por defecto solo muestra lo que cambiaría. Para escribir:
 *   node scripts/db/update-site-copy.mjs --apply            (usa .env.local)
 *   node scripts/db/update-site-copy.mjs --prod --apply     (usa .env.production)
 *   DATABASE_URL=... node scripts/db/update-site-copy.mjs --apply
 *
 * No toca contactos, redes, imágenes, destacados, testimonios, medios de pago,
 * Yape, cuentas bancarias, RUC ni zonas de envío. Las FAQ que no están en el
 * archivo se desactivan (no se borran) y pueden reactivarse desde el panel.
 */
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import postgres from "postgres";

const apply = process.argv.includes("--apply");
const isProd = process.argv.includes("--prod");

if (!process.env.DATABASE_URL) {
  const envFile = process.env.ENV_FILE || (isProd ? ".env.production" : ".env.local");
  dotenv.config(fs.existsSync(envFile) ? { path: envFile } : undefined);
}
if (!process.env.DATABASE_URL) {
  console.error("Falta DATABASE_URL (variable de entorno o archivo .env).");
  process.exit(1);
}

const copy = JSON.parse(fs.readFileSync(path.resolve("lib/site/presentation-copy.json"), "utf8"));
const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false });

function preview(value) {
  const text = typeof value === "string" ? value : JSON.stringify(value ?? null);
  const flat = text.replace(/\s+/g, " ");
  return flat.length > 90 ? `${flat.slice(0, 87)}…` : flat;
}

/** JSON con las claves ordenadas: jsonb de PostgreSQL no conserva el orden de las claves. */
function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value ?? null);
}

function diffFields(current, next, label) {
  const changes = [];
  for (const [key, value] of Object.entries(next)) {
    if (canonical(current?.[key]) !== canonical(value)) {
      changes.push({ key, from: current?.[key], to: value });
    }
  }
  if (changes.length === 0) {
    console.log(`\n${label}: sin cambios.`);
  } else {
    console.log(`\n${label}: ${changes.length} campo(s)`);
    for (const change of changes) {
      console.log(`  • ${change.key}\n      antes:  ${preview(change.from)}\n      después: ${preview(change.to)}`);
    }
  }
  return changes.length;
}

try {
  const [config] = await sql`SELECT settings, content FROM site_config WHERE id = 'default'`;
  const faqs = await sql`SELECT id, question, active FROM site_faqs ORDER BY sort_order, id`;

  let configChanges = 0;
  if (!config) {
    console.log("\nNo hay configuración guardada (site_config): la tienda ya usa los textos nuevos del código.");
  } else {
    configChanges += diffFields(config.content, copy.content, "Contenido web");
    configChanges += diffFields(config.settings, copy.settings, "Configuración de la tienda");
  }

  const newIds = new Set(copy.faqs.map((faq) => faq.id));
  const toDeactivate = faqs.filter((faq) => faq.active && !newIds.has(faq.id));
  console.log(`\nPreguntas frecuentes: ${copy.faqs.length} se crean o actualizan; ${toDeactivate.length} existentes se desactivan.`);
  for (const faq of toDeactivate) console.log(`  – desactivar: ${faq.question}`);

  if (!apply) {
    console.log("\nModo revisión: no se escribió nada. Ejecuta de nuevo con --apply para aplicar.");
  } else {
    await sql.begin(async (tx) => {
      if (config && configChanges > 0) {
        await tx`
          UPDATE site_config
          SET content = content || ${tx.json(copy.content)},
              settings = settings || ${tx.json(copy.settings)}
          WHERE id = 'default'
        `;
      }
      for (const faq of copy.faqs) {
        await tx`
          INSERT INTO site_faqs (id, question, answer, active, sort_order)
          VALUES (${faq.id}, ${faq.question}, ${faq.answer}, true, ${faq.sortOrder})
          ON CONFLICT (id) DO UPDATE
          SET question = EXCLUDED.question, answer = EXCLUDED.answer, active = true, sort_order = EXCLUDED.sort_order
        `;
      }
      if (toDeactivate.length > 0) {
        await tx`UPDATE site_faqs SET active = false WHERE id IN ${tx(toDeactivate.map((faq) => faq.id))}`;
      }
    });
    console.log("\nTextos aplicados. La tienda los mostrará al recargar.");
  }
} finally {
  await sql.end();
}
