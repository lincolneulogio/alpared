import { and, count, eq, isNotNull, ne, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { orders } from "@/lib/db/schema/orders";
import { solesFromCents } from "@/lib/currency";
import { listOrdersPage, type AdminOrder } from "@/lib/admin/orders/list";
import { pipelineStageSql } from "@/lib/admin/orders/stage-sql";
import { PIPELINE_STAGES, type PipelineStage } from "@/lib/orders/pipeline";

type OrderStatus = (typeof orders.$inferSelect)["status"];
type ShipmentStatus = (typeof orders.$inferSelect)["shipmentStatus"];

const ORDER_STATUSES: readonly OrderStatus[] = ["pendiente", "confirmado", "preparando", "en-camino", "entregado", "cancelado"];
const SHIPMENT_STATUSES: readonly ShipmentStatus[] = ["pendiente", "preparando", "en-ruta", "entregado", "incidencia"];

export interface AdminOrderSummary {
  total: number;
  byStatus: Record<OrderStatus, number>;
  byStage: Record<PipelineStage, number>;
  /** Solo pedidos no cancelados, como el tablero de Envíos. */
  byShipment: Record<ShipmentStatus, number>;
  /** Saldos contra entrega por cobrar: adelanto confirmado y saldo pendiente. */
  receivable: { amount: number; orders: number };
  recent: AdminOrder[];
}

function tally<K extends string>(keys: readonly K[], rows: readonly { key: string; n: number }[]): Record<K, number> {
  const result = Object.fromEntries(keys.map((key) => [key, 0])) as Record<K, number>;
  for (const { key, n } of rows) if (key in result) result[key as K] = n;
  return result;
}

/** Contadores del panel calculados en la base, sin descargar los pedidos. */
export async function getOrderSummary(recentLimit = 5): Promise<AdminOrderSummary> {
  const [statusRows, stageRows, shipmentRows, [receivable], recent] = await Promise.all([
    db.select({ key: orders.status, n: count() }).from(orders).groupBy(orders.status),
    db.select({ key: pipelineStageSql, n: count() }).from(orders).groupBy(pipelineStageSql),
    db.select({ key: orders.shipmentStatus, n: count() }).from(orders)
      .where(ne(orders.status, "cancelado")).groupBy(orders.shipmentStatus),
    db.select({
      cents: sql<string>`coalesce(sum(${orders.totalCents} - ${orders.depositCents}), 0)`,
      n: count(),
    }).from(orders).where(and(
      ne(orders.status, "cancelado"),
      eq(orders.paymentStatus, "confirmado"),
      isNotNull(orders.depositCents),
      ne(orders.balanceStatus, "confirmado"),
    )),
    recentLimit > 0
      ? listOrdersPage({ page: 1, pageSize: recentLimit, sort: "createdAt", dir: "desc", scope: "orders" })
      : Promise.resolve({ items: [] }),
  ]);

  const byStatus = tally(ORDER_STATUSES, statusRows);
  return {
    total: Object.values(byStatus).reduce((sum, n) => sum + n, 0),
    byStatus,
    byStage: tally(PIPELINE_STAGES.map(({ id }) => id), stageRows),
    byShipment: tally(SHIPMENT_STATUSES, shipmentRows),
    receivable: { amount: solesFromCents(Number(receivable?.cents ?? 0)), orders: receivable?.n ?? 0 },
    recent: recent.items,
  };
}
