#!/usr/bin/env node
/**
 * Suite de Diagnóstico de Base de Datos para AlpaRed (PostgreSQL / Neon).
 * Ejecuta validaciones exhaustivas sobre:
 * 1. Pedidos huérfanos y anomalías de órdenes (orders / order_items)
 * 2. Inconsistencias de inventario y stock (inventory_movements / inventory_settings)
 * 3. Errores y acumulación en sesiones de Better Auth (session / user / account)
 * 4. Estado y paridad de migraciones Drizzle (__drizzle_migrations vs _journal.json)
 */
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import postgres from "postgres";

const cwd = process.cwd();
const envLocalPath = path.resolve(cwd, ".env.local");
const envPath = path.resolve(cwd, ".env");

if (fs.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath });
} else if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
}

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error("❌ Error: DATABASE_URL no encontrada en .env.local");
  process.exit(1);
}

const sql = postgres(databaseUrl, {
  max: 1,
  idle_timeout: 5,
  connect_timeout: 10,
});

const colors = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
  gray: "\x1b[90m",
};

function printHeader(title) {
  console.log(`\n${colors.bold}${colors.cyan}══════════════════════════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.bold}${colors.cyan}  🔍 ${title}${colors.reset}`);
  console.log(`${colors.bold}${colors.cyan}══════════════════════════════════════════════════════════════${colors.reset}\n`);
}

function printStatus(ok, label, details = "") {
  const icon = ok ? "✅" : "⚠️";
  const color = ok ? colors.green : colors.yellow;
  console.log(`  ${icon} ${color}${label}${colors.reset}${details ? ` ${colors.gray}(${details})${colors.reset}` : ""}`);
}

function printError(label, details = "") {
  console.log(`  ❌ ${colors.red}${label}${colors.reset}${details ? ` ${colors.gray}(${details})${colors.reset}` : ""}`);
}

async function runDiagnostics() {
  printHeader("DIAGNÓSTICO INTEGRAL DE BASE DE DATOS - PUCA PUNTA");
  const startTime = Date.now();
  let totalIssues = 0;

  try {
    // -------------------------------------------------------------
    // 0. Conectividad y Versión de PostgreSQL
    // -------------------------------------------------------------
    const [pgInfo] = await sql`SELECT version(), current_database() as db_name, now() as db_now`;
    console.log(`  📦 Base de datos conectada: ${colors.bold}${pgInfo.db_name}${colors.reset}`);
    console.log(`  🕒 Hora servidor BD: ${colors.gray}${pgInfo.db_now}${colors.reset}`);
    console.log(`  ⚙️  Motor: ${colors.gray}${pgInfo.version.split(" on ")[0]}${colors.reset}\n`);

    // -------------------------------------------------------------
    // 1. Diagnóstico de Pedidos Huérfanos e Inconsistencias de Órdenes
    // -------------------------------------------------------------
    printHeader("1. DIAGNÓSTICO DE PEDIDOS Y ÓRDENES");

    // 1.1 Órdenes sin ítems
    const ordersWithoutItems = await sql`
      SELECT o.id, o.number, o.buyer_name, o.created_at
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      WHERE oi.id IS NULL
    `;
    if (ordersWithoutItems.length === 0) {
      printStatus(true, "Pedidos sin ítems asociados (huérfanos)", "0 encontrados");
    } else {
      printError(`Pedidos huérfanos sin ítems detectados: ${ordersWithoutItems.length}`);
      ordersWithoutItems.slice(0, 5).forEach(o => console.log(`     ↳ Orden #${o.number} (ID: ${o.id}) - ${o.buyer_name}`));
      totalIssues += ordersWithoutItems.length;
    }

    // 1.2 Ítems sin pedido asociado
    const itemsWithoutOrder = await sql`
      SELECT oi.id, oi.product_name, oi.order_id
      FROM order_items oi
      LEFT JOIN orders o ON oi.order_id = o.id
      WHERE o.id IS NULL
    `;
    if (itemsWithoutOrder.length === 0) {
      printStatus(true, "Ítems con referencia a orden rota", "0 encontrados");
    } else {
      printError(`Ítems de orden huérfanos sin pedido existente: ${itemsWithoutOrder.length}`);
      totalIssues += itemsWithoutOrder.length;
    }

    // 1.3 Ítems que apuntan a productos eliminados o inexistentes
    const itemsWithMissingProduct = await sql`
      SELECT oi.id, oi.product_id, oi.product_name, oi.order_id
      FROM order_items oi
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE p.id IS NULL
    `;
    if (itemsWithMissingProduct.length === 0) {
      printStatus(true, "Ítems con productos eliminados en catálogo", "0 encontrados");
    } else {
      printStatus(false, `Ítems con referencia a productos eliminados: ${itemsWithMissingProduct.length}`, "histórico");
    }

    // 1.4 Pedidos con userId que no existe en tabla user
    const ordersWithOrphanUser = await sql`
      SELECT o.id, o.number, o.user_id, o.buyer_email
      FROM orders o
      LEFT JOIN "user" u ON o.user_id = u.id
      WHERE o.user_id IS NOT NULL AND u.id IS NULL
    `;
    if (ordersWithOrphanUser.length === 0) {
      printStatus(true, "Pedidos con cliente (user_id) huérfano", "0 encontrados");
    } else {
      printError(`Pedidos con usuario asociado que ya no existe: ${ordersWithOrphanUser.length}`);
      totalIssues += ordersWithOrphanUser.length;
    }

    // 1.5 Pedidos pagados pero con inventario sin comprometer
    const paidWithoutCommittedInventory = await sql`
      SELECT o.id, o.number, o.payment_status, o.inventory_committed
      FROM orders o
      WHERE o.payment_status = 'confirmado' AND o.inventory_committed = false AND o.sourcing_status IS NULL
    `;
    if (paidWithoutCommittedInventory.length === 0) {
      printStatus(true, "Pedidos pagados con inventario no comprometido", "0 encontrados");
    } else {
      printError(`Pedidos pagados pero sin comprometer inventario: ${paidWithoutCommittedInventory.length}`);
      paidWithoutCommittedInventory.slice(0, 5).forEach(o => console.log(`     ↳ Orden #${o.number} (Pagada, pero inventory_committed = false)`));
      totalIssues += paidWithoutCommittedInventory.length;
    }

    // 1.6 Pedidos cancelados con inventario aún marcado como comprometido
    const cancelledWithCommittedInventory = await sql`
      SELECT o.id, o.number, o.status, o.inventory_committed
      FROM orders o
      WHERE o.status = 'cancelado' AND o.inventory_committed = true
    `;
    if (cancelledWithCommittedInventory.length === 0) {
      printStatus(true, "Pedidos cancelados con inventario retenido", "0 encontrados");
    } else {
      printError(`Pedidos cancelados que aún retienen inventario: ${cancelledWithCommittedInventory.length}`);
      totalIssues += cancelledWithCommittedInventory.length;
    }

    // -------------------------------------------------------------
    // 2. Diagnóstico de Inconsistencias de Stock (inventory.ts)
    // -------------------------------------------------------------
    printHeader("2. DIAGNÓSTICO DE INVENTARIO Y STOCK");

    // 2.1 Movimientos con cantidades sin efecto (quantity = 0) o inconsistencia de signo
    // En AlpaRed: 'salida' usa cantidades negativas, 'entrada' positivas, 'ajuste' con signo
    const invalidQuantityMovements = await sql`
      SELECT id, product_name, quantity, type, reason, created_at
      FROM inventory_movements
      WHERE quantity = 0
         OR (type = 'salida' AND quantity > 0)
         OR (type = 'entrada' AND quantity < 0)
    `;
    if (invalidQuantityMovements.length === 0) {
      printStatus(true, "Convención de signos y movimientos sin efecto (quantity = 0)", "100% consistentes");
    } else {
      printError(`Movimientos con inconsistencia de signo o cantidad cero: ${invalidQuantityMovements.length}`);
      invalidQuantityMovements.forEach(m => console.log(`     ↳ ID: ${m.id} | ${m.product_name} | Tipo: ${m.type} | Cantidad: ${m.quantity} | Motivo: ${m.reason}`));
      totalIssues += invalidQuantityMovements.length;
    }

    // 2.2 Movimientos de producto inexistente
    const movementsWithMissingProduct = await sql`
      SELECT im.id, im.product_id, im.product_name
      FROM inventory_movements im
      LEFT JOIN products p ON im.product_id = p.id
      WHERE p.id IS NULL
    `;
    if (movementsWithMissingProduct.length === 0) {
      printStatus(true, "Movimientos de inventario con producto huérfano", "0 encontrados");
    } else {
      printError(`Movimientos apuntando a productos inexistentes: ${movementsWithMissingProduct.length}`);
      totalIssues += movementsWithMissingProduct.length;
    }

    // 2.3 Movimientos vinculados a orden inexistente
    const movementsWithMissingOrder = await sql`
      SELECT im.id, im.order_id, im.product_name
      FROM inventory_movements im
      LEFT JOIN orders o ON im.order_id = o.id
      WHERE im.order_id IS NOT NULL AND o.id IS NULL
    `;
    if (movementsWithMissingOrder.length === 0) {
      printStatus(true, "Movimientos de orden con order_id inexistente", "0 encontrados");
    } else {
      printError(`Movimientos de inventario con orden inexistente: ${movementsWithMissingOrder.length}`);
      totalIssues += movementsWithMissingOrder.length;
    }

    // 2.4 Movimientos de salida vinculados a orden cancelada
    const movementsOnCancelledOrders = await sql`
      SELECT im.id, im.order_id, im.quantity, o.number
      FROM inventory_movements im
      JOIN orders o ON im.order_id = o.id
      WHERE o.status = 'cancelado' AND im.type = 'salida'
    `;
    if (movementsOnCancelledOrders.length === 0) {
      printStatus(true, "Salidas de stock activas en órdenes canceladas", "0 encontrados");
    } else {
      printError(`Salidas de stock vinculadas a órdenes canceladas no revertidas: ${movementsOnCancelledOrders.length}`);
      totalIssues += movementsOnCancelledOrders.length;
    }

    // 2.5 Productos con stock negativo en la tabla products
    const [settings] = await sql`SELECT min_stock FROM inventory_settings LIMIT 1`;
    const minStockThreshold = settings?.min_stock ?? 7;

    const negativeStockProducts = await sql`
      SELECT id, name, stock
      FROM products
      WHERE stock < 0
    `;
    if (negativeStockProducts.length === 0) {
      printStatus(true, "Productos con stock negativo en tabla products", "0 encontrados");
    } else {
      printError(`Productos con stock negativo: ${negativeStockProducts.length}`);
      negativeStockProducts.forEach(p => console.log(`     ↳ ${p.name} (ID: ${p.id}): ${p.stock} unidades`));
      totalIssues += negativeStockProducts.length;
    }

    // 2.6 Productos con stock bajo o agotado (≤ min_stock)
    const lowStockProducts = await sql`
      SELECT id, name, stock
      FROM products
      WHERE stock >= 0 AND stock <= ${minStockThreshold} AND is_active = true
      ORDER BY stock ASC
    `;
    if (lowStockProducts.length === 0) {
      printStatus(true, `Productos bajo el stock mínimo (≤ ${minStockThreshold})`, "todos abastecidos");
    } else {
      printStatus(false, `Productos activos con stock crítico o bajo (≤ ${minStockThreshold} unids)`, `${lowStockProducts.length} productos`);
      lowStockProducts.slice(0, 5).forEach(p => console.log(`     ↳ ${p.name}: ${p.stock} unidades`));
    }

    // -------------------------------------------------------------
    // 3. Diagnóstico de Sesiones y Better Auth (auth.ts)
    // -------------------------------------------------------------
    printHeader("3. DIAGNÓSTICO DE SESIONES Y BETTER AUTH");

    // 3.1 Sesiones expiradas acumuladas
    const expiredSessions = await sql`
      SELECT count(*)::int as count
      FROM session
      WHERE expires_at < now()
    `;
    const expiredCount = expiredSessions[0]?.count ?? 0;
    if (expiredCount === 0) {
      printStatus(true, "Sesiones expiradas en tabla session", "tabla limpia");
    } else {
      printStatus(false, `Sesiones expiradas pendientes de depuración: ${expiredCount}`, "pueden limpiarse");
    }

    // 3.2 Sesiones huérfanas sin usuario
    const orphanSessions = await sql`
      SELECT s.id, s.user_id
      FROM session s
      LEFT JOIN "user" u ON s.user_id = u.id
      WHERE u.id IS NULL
    `;
    if (orphanSessions.length === 0) {
      printStatus(true, "Sesiones huérfanas sin usuario correspondiente", "0 encontradas");
    } else {
      printError(`Sesiones huérfanas pertenecientes a usuarios borrados: ${orphanSessions.length}`);
      totalIssues += orphanSessions.length;
    }

    // 3.3 Sesiones activas pertenecientes a usuarios inactivos / bloqueados
    const activeSessionsOnDisabledUsers = await sql`
      SELECT s.id, s.user_id, u.email
      FROM session s
      JOIN "user" u ON s.user_id = u.id
      WHERE u.is_active = false AND s.expires_at > now()
    `;
    if (activeSessionsOnDisabledUsers.length === 0) {
      printStatus(true, "Sesiones activas de usuarios inactivos o suspendidos", "0 encontradas");
    } else {
      printError(`Sesiones activas de usuarios bloqueados/inactivos: ${activeSessionsOnDisabledUsers.length}`);
      totalIssues += activeSessionsOnDisabledUsers.length;
    }

    // 3.4 Cuentas huérfanas en account
    const orphanAccounts = await sql`
      SELECT a.id, a.user_id, a.provider_id
      FROM account a
      LEFT JOIN "user" u ON a.user_id = u.id
      WHERE u.id IS NULL
    `;
    if (orphanAccounts.length === 0) {
      printStatus(true, "Cuentas en tabla account sin usuario", "0 encontradas");
    } else {
      printError(`Cuentas huérfanas en account: ${orphanAccounts.length}`);
      totalIssues += orphanAccounts.length;
    }

    // 3.5 Invitaciones de staff vencidas
    const expiredStaffInvitations = await sql`
      SELECT id, email, expires_at
      FROM staff_invitation
      WHERE expires_at < now()
    `;
    if (expiredStaffInvitations.length === 0) {
      printStatus(true, "Invitaciones de staff vencidas pendientes", "0 encontradas");
    } else {
      printStatus(false, `Invitaciones de staff vencidas sin consumir: ${expiredStaffInvitations.length}`);
    }

    // -------------------------------------------------------------
    // 4. Validación de Migraciones de Drizzle
    // -------------------------------------------------------------
    printHeader("4. VALIDACIÓN DE MIGRACIONES DRIZZLE");

    // 4.1 Comprobar tabla de migraciones
    const migrationTableCheck = await sql`
      SELECT to_regclass('drizzle.__drizzle_migrations') as drizzle_schema_table,
             to_regclass('public.__drizzle_migrations') as public_schema_table
    `;
    const tableName = migrationTableCheck[0]?.drizzle_schema_table || migrationTableCheck[0]?.public_schema_table;

    if (!tableName) {
      printError("No se encontró la tabla de migraciones de Drizzle (__drizzle_migrations)");
      totalIssues++;
    } else {
      printStatus(true, `Tabla de migraciones localizada: ${tableName}`);

      // Leer migraciones aplicadas
      const appliedMigrations = await sql`
        SELECT id, hash, created_at
        FROM drizzle.__drizzle_migrations
        ORDER BY created_at ASC
      `.catch(async () => {
        return await sql`
          SELECT id, hash, created_at
          FROM public.__drizzle_migrations
          ORDER BY created_at ASC
        `;
      });

      // Leer archivo _journal.json local
      const journalPath = path.resolve(cwd, "drizzle", "meta", "_journal.json");
      if (fs.existsSync(journalPath)) {
        const journal = JSON.parse(fs.readFileSync(journalPath, "utf-8"));
        const localEntries = journal.entries || [];

        console.log(`  📄 Migraciones en código local (_journal.json): ${localEntries.length}`);
        console.log(`  🗄️  Migraciones aplicadas en base de datos:     ${appliedMigrations.length}`);

        if (appliedMigrations.length === localEntries.length) {
          printStatus(true, "Paridad exacta de migraciones: La base de datos está 100% al día");
        } else if (appliedMigrations.length < localEntries.length) {
          const pendingCount = localEntries.length - appliedMigrations.length;
          printError(`Hay ${pendingCount} migraciones locales pendientes de aplicar en la BD`, "ejecutar pnpm db:migrate");
          totalIssues++;
        } else {
          printStatus(false, "La base de datos tiene más migraciones registradas que el repositorio local", "revisar sincronización");
        }
      }
    }

    // 4.2 Verificación de existencia de tablas maestras del esquema
    const requiredTables = [
      "user", "session", "account", "orders", "order_items",
      "products", "categories", "inventory_movements", "inventory_settings",
      "audit_log", "coupons", "carts", "cart_items"
    ];

    const existingTablesResult = await sql`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
    `;
    const existingTableNames = new Set(existingTablesResult.map(t => t.table_name));
    const missingTables = requiredTables.filter(t => !existingTableNames.has(t));

    if (missingTables.length === 0) {
      printStatus(true, `Todas las tablas maestras (${requiredTables.length}) existen en schema public`);
    } else {
      printError(`Tablas maestras faltantes en PostgreSQL: ${missingTables.join(", ")}`);
      totalIssues += missingTables.length;
    }

  } catch (error) {
    console.error(`\n❌ Error fatal ejecutando diagnóstico:`, error);
    process.exit(1);
  } finally {
    await sql.end();
  }

  // -------------------------------------------------------------
  // Resumen Final
  // -------------------------------------------------------------
  const duration = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log(`\n${colors.bold}${colors.cyan}══════════════════════════════════════════════════════════════${colors.reset}`);
  if (totalIssues === 0) {
    console.log(`${colors.bold}${colors.green}  🎉 DIAGNÓSTICO EXITOSO: 0 inconsistencias críticas detectadas (${duration}s)${colors.reset}`);
  } else {
    console.log(`${colors.bold}${colors.yellow}  ⚠️  DIAGNÓSTICO COMPLETADO: Se detectaron ${totalIssues} observaciones/inconsistencias (${duration}s)${colors.reset}`);
  }
  console.log(`${colors.bold}${colors.cyan}══════════════════════════════════════════════════════════════${colors.reset}\n`);

  process.exit(totalIssues > 0 ? 1 : 0);
}

runDiagnostics();
