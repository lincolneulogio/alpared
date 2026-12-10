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

  // 2. Better Auth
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

  // 3. Migraciones Drizzle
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
      expiredSessions: expiredSessionsCount,
      orphanSessions: orphanSessions.length,
      activeSessionsDisabledUsers: activeSessionsDisabledUsers.length,
      appliedMigrations: appliedMigrations.length,
    },
  };
}
