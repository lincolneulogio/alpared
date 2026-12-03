/**
 * Seed mínimo: crea datos básicos para que la app funcione
 * Solo lo necesario para que la página home no falle
 */
import dotenv from "dotenv";
import postgres from "postgres";

const isProd = process.argv.includes("--prod");

if (!process.env.DATABASE_URL) {
  const envFile = isProd ? ".env.production" : ".env.local";
  if (dotenv.config({ path: envFile }).error) {
    dotenv.config();
  }
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("Falta DATABASE_URL");
  process.exit(1);
}

const sql = postgres(databaseUrl, { max: 1 });

try {
  console.log("==> Creando datos mínimos...\n");

  // 1. Crear categorías
  console.log("✓ Creando categorías...");
  await sql`
    INSERT INTO categories (id, name, slug, is_active, created_at, updated_at)
    VALUES
      ('cat-alpacas', 'Alpacas', 'alpacas', true, NOW(), NOW()),
      ('cat-ovinos', 'Ovinos', 'ovinos', true, NOW(), NOW())
    ON CONFLICT (id) DO NOTHING
  `;

  // 2. Crear productos mínimos
  console.log("✓ Creando productos...");
  await sql`
    INSERT INTO products (
      id, name, slug, description, category_id, price_cents,
      unit, availability, type, stock, is_active, created_at, updated_at
    ) VALUES
      ('prod-1', 'Alpaca Huacaya', 'alpaca-huacaya', 'Alpaca de raza Huacaya', 'cat-alpacas', 50000, 'unidad', 'in_stock', 'animal', 5, true, NOW(), NOW()),
      ('prod-2', 'Ovino Corriedale', 'ovino-corriedale', 'Ovino raza Corriedale', 'cat-ovinos', 30000, 'unidad', 'in_stock', 'animal', 3, true, NOW(), NOW())
    ON CONFLICT (id) DO NOTHING
  `;

  // 3. Crear variantes de productos
  console.log("✓ Creando variantes...");
  await sql`
    INSERT INTO product_variants (
      id, product_id, sku, name, price_cents, stock, is_active, created_at
    ) VALUES
      ('var-1', 'prod-1', 'SKU-001', 'Alpaca Huacaya - Estándar', 50000, 5, true, NOW()),
      ('var-2', 'prod-2', 'SKU-002', 'Ovino Corriedale - Estándar', 30000, 3, true, NOW())
    ON CONFLICT (id) DO NOTHING
  `;

  console.log("\n✅ Datos mínimos creados:");
  console.log("   • 2 categorías");
  console.log("   • 2 productos");
  console.log("   • 2 variantes");
  console.log("\n🚀 La app debería funcionar ahora sin errores 500");

} catch (err) {
  console.error("❌ Error:", err.message);
  process.exit(1);
} finally {
  await sql.end();
}
