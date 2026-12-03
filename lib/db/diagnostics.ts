import "server-only";

import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

export interface DiagnosticIssue {
  severity: "error" | "warning";
  code: string;
  message: string;
  details?: unknown;
}

export interface DiagnosticReport {
  timestamp: string;
  database: string;
  durationMs: number;
  healthy: boolean;
  issues: DiagnosticIssue[];
  metrics: {
    ordersWithoutItems: number;
    itemsWithoutOrder: number;
    paidWithoutInventoryCommit: number;
    invalidQuantityMovements: number;
    lowStockActiveProducts: number;
    expiredSessions: number;
    orphanSessions: number;
    activeSessionsDisabledUsers: number;
    appliedMigrations: number;
  };
}

/**
 * Ejecuta el conjunto completo de validaciones de diagnóstico sobre la base de datos de AlpaRed.
 */
export async function runDatabaseDiagnostics(): Promise<DiagnosticReport> {
  const start = performance.now();
  const issues: DiagnosticIssue[] = [];

  // Conectividad
  const [pgInfo] = (await db.execute<{ db_name: string }>(
    sql`SELECT current_database() as db_name`
  )) as unknown as [{ db_name: string }];

  // 1. Pedidos Huérfanos
  const ordersWithoutItems = (await db.execute(sql`
    SELECT o.id, o.number
    FROM orders o
    LEFT JOIN order_items oi ON o.id = oi.order_id
    WHERE oi.id IS NULL
  `)) as unknown as { id: string; number: string }[];

  if (ordersWithoutItems.length > 0) {
    issues.push({
      severity: "error",
      code: "ORPHAN_ORDERS",
      message: `Se encontraron ${ordersWithoutItems.length} órdenes sin ítems de compra asociados.`,
      details: ordersWithoutItems,
    });
  }

  const itemsWithoutOrder = (await db.execute(sql`
    SELECT oi.id, oi.order_id
    FROM order_items oi
    LEFT JOIN orders o ON oi.order_id = o.id
    WHERE o.id IS NULL
  `)) as unknown as { id: string; order_id: string }[];

  if (itemsWithoutOrder.length > 0) {
    issues.push({
      severity: "error",
      code: "ORPHAN_ORDER_ITEMS",
      message: `Se encontraron ${itemsWithoutOrder.length} ítems de orden cuya orden principal no existe.`,
      details: itemsWithoutOrder,
    });
  }

  const paidWithoutInventoryCommit = (await db.execute(sql`
    SELECT o.id, o.number
    FROM orders o
    WHERE o.payment_status = 'confirmado' AND o.inventory_committed = false AND o.sourcing_status IS NULL
  `)) as unknown as { id: string; number: string }[];

  if (paidWithoutInventoryCommit.length > 0) {
    issues.push({
      severity: "error",
      code: "PAID_WITHOUT_INVENTORY_COMMIT",
      message: `Se encontraron ${paidWithoutInventoryCommit.length} órdenes pagadas sin inventario comprometido.`,
      details: paidWithoutInventoryCommit,
    });
  }

  // 2. Inventario y Stock
  const invalidQuantityMovements = (await db.execute(sql`
    SELECT id, product_name, quantity, type
    FROM inventory_movements
    WHERE quantity = 0
       OR (type = 'salida' AND quantity > 0)
       OR (type = 'entrada' AND quantity < 0)
  `)) as unknown as { id: string; product_name: string; quantity: number; type: string }[];

  if (invalidQuantityMovements.length > 0) {
    issues.push({
      severity: "error",
      code: "INVALID_INVENTORY_SIGN",
      message: `Se detectaron ${invalidQuantityMovements.length} movimientos con signo o cantidad inválida.`,
      details: invalidQuantityMovements,
    });
  }

  const lowStockProducts = (await db.execute(sql`
    SELECT p.id, p.name, p.stock
    FROM products p
    WHERE p.stock <= (SELECT COALESCE(min_stock, 7) FROM inventory_settings LIMIT 1)
      AND p.is_active = true
  `)) as unknown as { id: string; name: string; stock: number }[];

  if (lowStockProducts.length > 0) {
    issues.push({
      severity: "warning",
      code: "LOW_STOCK_ALERT",
      message: `${lowStockProducts.length} artículos activos están en o por debajo del stock mínimo.`,
      details: lowStockProducts,
    });
  }

  // 3. Better Auth
  const [expiredSessionsRow] = (await db.execute<{ count: number }>(sql`
    SELECT count(*)::int as count FROM session WHERE expires_at < now()
  `)) as unknown as [{ count: number }];
  const expiredSessionsCount = expiredSessionsRow?.count ?? 0;

  if (expiredSessionsCount > 100) {
    issues.push({
      severity: "warning",
      code: "HIGH_EXPIRED_SESSIONS",
      message: `Hay ${expiredSessionsCount} sesiones expiradas pendientes de depuración en la tabla session.`,
    });
  }

  const orphanSessions = (await db.execute(sql`
    SELECT s.id, s.user_id
    FROM session s
    LEFT JOIN "user" u ON s.user_id = u.id
    WHERE u.id IS NULL
  `)) as unknown as { id: string; user_id: string }[];

  if (orphanSessions.length > 0) {
    issues.push({
      severity: "error",
      code: "ORPHAN_SESSIONS",
      message: `Se encontraron ${orphanSessions.length} sesiones huérfanas sin usuario asociado.`,
      details: orphanSessions,
    });
  }

  const activeSessionsDisabledUsers = (await db.execute(sql`
    SELECT s.id, s.user_id, u.email
    FROM session s
    JOIN "user" u ON s.user_id = u.id
    WHERE u.is_active = false AND s.expires_at > now()
  `)) as unknown as { id: string; user_id: string; email: string }[];

  if (activeSessionsDisabledUsers.length > 0) {
    issues.push({
      severity: "error",
      code: "ACTIVE_SESSIONS_ON_DISABLED_USERS",
      message: `Existen ${activeSessionsDisabledUsers.length} sesiones activas pertenecientes a usuarios suspendidos.`,
      details: activeSessionsDisabledUsers,
    });
  }

  // 4. Migraciones Drizzle
  const appliedMigrations = (await db.execute(sql`
    SELECT id, hash FROM drizzle.__drizzle_migrations
  `).catch(async () => {
    return await db.execute(sql`SELECT id, hash FROM public.__drizzle_migrations`);
  })) as unknown as { id: number; hash: string }[];

  const durationMs = Math.round(performance.now() - start);

  return {
    timestamp: new Date().toISOString(),
    database: pgInfo?.db_name ?? "unknown",
    durationMs,
    healthy: issues.every((i) => i.severity !== "error"),
    issues,
    metrics: {
      ordersWithoutItems: ordersWithoutItems.length,
      itemsWithoutOrder: itemsWithoutOrder.length,
      paidWithoutInventoryCommit: paidWithoutInventoryCommit.length,
      invalidQuantityMovements: invalidQuantityMovements.length,
      lowStockActiveProducts: lowStockProducts.length,
      expiredSessions: expiredSessionsCount,
      orphanSessions: orphanSessions.length,
      activeSessionsDisabledUsers: activeSessionsDisabledUsers.length,
      appliedMigrations: appliedMigrations.length,
    },
  };
}
