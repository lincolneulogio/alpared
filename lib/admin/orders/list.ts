import { and, asc, count, desc, eq, ilike, inArray, ne, or, sql, type SQL } from "drizzle-orm";

import { db } from "@/lib/db";
import { orderItems, orders } from "@/lib/db/schema/orders";
import { solesFromCents } from "@/lib/currency";
import type { AdminOrderListQuery, AdminOrderPage } from "@/lib/admin/orders/list-query";
import { pipelineStageSql } from "@/lib/admin/orders/stage-sql";

type OrderRow = typeof orders.$inferSelect;
type OrderItemRow = typeof orderItems.$inferSelect;

/** Pedido tal como lo consume el panel (montos en soles, fechas ISO). */
export function toAdminOrder(order: OrderRow, items: readonly OrderItemRow[]) {
  return {
    id: order.id,
    number: order.number,
    status: order.status,
    dateISO: order.createdAt.toISOString().slice(0, 10),
    dateLabel: order.createdAt.toLocaleString("es-PE", { day: "numeric", month: "long", year: "numeric" }),
    subtotal: solesFromCents(order.subtotalCents),
    discount: solesFromCents(order.discountCents),
    taxBase: solesFromCents(order.taxBaseCents),
    igv: solesFromCents(order.igvCents),
    shipping: solesFromCents(order.shippingCents),
    total: solesFromCents(order.totalCents),
    documentKind: order.documentKind,
    buyerDni: order.buyerDni,
    buyerRuc: order.buyerRuc,
    buyerBusinessName: order.buyerBusinessName,
    fiscalSeries: order.fiscalSeries,
    fiscalNumber: order.fiscalNumber,
    shippingMethod: order.shippingMethod,
    payment: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    sourcingStatus: order.sourcingStatus,
    cardAttemptStatus: order.cardAttemptStatus,
    paymentReference: order.paymentReference,
    paymentRejectReason: order.paymentRejectReason,
    paidAt: order.paidAt?.toISOString() ?? null,
    deposit: order.depositCents === null ? null : solesFromCents(order.depositCents),
    balanceStatus: order.balanceStatus,
    balanceReference: order.balanceReference,
    balancePaidAt: order.balancePaidAt?.toISOString() ?? null,
    logisticsCost: order.logisticsCostCents === null ? null : solesFromCents(order.logisticsCostCents),
    internalNotes: order.internalNotes,
    shipmentCarrier: order.shipmentCarrier,
    shipmentTracking: order.shipmentTracking,
    shipmentStatus: order.shipmentStatus,
    buyerName: order.buyerName,
    buyerPhone: order.buyerPhone,
    address: `${order.shippingAddress}, ${order.shippingDistrict}, ${order.shippingProvince}, ${order.shippingDepartment}`,
    shippingDepartment: order.shippingDepartment,
    shippingProvince: order.shippingProvince,
    shippingDistrict: order.shippingDistrict,
    lines: items.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      qty: item.quantity,
      unitPriceCents: item.unitPriceCents,
      lineTotalCents: item.lineTotalCents,
      imageSrc: item.imageSrc,
      categorySlug: item.categorySlug,
      supplierUnitCostCents: item.supplierUnitCostCents,
      supplierPurchasedAt: item.supplierPurchasedAt?.toISOString() ?? null,
      supplierBalancePaidAt: item.supplierBalancePaidAt?.toISOString() ?? null,
    })),
  };
}

export type AdminOrder = ReturnType<typeof toAdminOrder>;

/** Carga las líneas de los pedidos dados (solo los de la página) y los mapea. */
async function withLines(rows: readonly OrderRow[]): Promise<AdminOrder[]> {
  if (rows.length === 0) return [];
  const items = await db.select().from(orderItems).where(inArray(orderItems.orderId, rows.map((order) => order.id)));
  const byOrder = Map.groupBy(items, (item) => item.orderId);
  return rows.map((order) => toAdminOrder(order, byOrder.get(order.id) ?? []));
}

/** Escapa comodines de LIKE para buscar el texto literal. */
function likePattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

function searchCondition(raw: string): SQL | undefined {
  const text = raw.replace("#", "").trim();
  if (!text) return undefined;
  const pattern = likePattern(text);
  return or(
    ilike(orders.number, pattern),
    ilike(orders.id, pattern),
    ilike(orders.buyerName, pattern),
    ilike(orders.shippingDepartment, pattern),
    ilike(orders.shippingProvince, pattern),
    ilike(orders.shippingDistrict, pattern),
    ilike(sql`coalesce(${orders.shipmentCarrier}, '')`, pattern),
    ilike(sql`coalesce(${orders.shipmentTracking}, '')`, pattern),
  );
}

export function orderListConditions(query: Omit<AdminOrderListQuery, "page" | "pageSize" | "sort" | "dir">): SQL | undefined {
  return and(
    query.q ? searchCondition(query.q) : undefined,
    query.status ? eq(orders.status, query.status) : undefined,
    query.excludeCancelled ? ne(orders.status, "cancelado") : undefined,
    query.paymentStatus ? eq(orders.paymentStatus, query.paymentStatus) : undefined,
    query.shipmentStatus ? eq(orders.shipmentStatus, query.shipmentStatus) : undefined,
    query.shippingMethod ? eq(orders.shippingMethod, query.shippingMethod) : undefined,
    query.department ? eq(orders.shippingDepartment, query.department) : undefined,
    query.province ? eq(orders.shippingProvince, query.province) : undefined,
    query.district ? eq(orders.shippingDistrict, query.district) : undefined,
    query.stages?.length ? inArray(pipelineStageSql, query.stages) : undefined,
  );
}

const SORT_COLUMNS = {
  createdAt: orders.createdAt,
  number: orders.number,
  buyerName: orders.buyerName,
  total: orders.totalCents,
  status: orders.status,
} as const;

/** Página de pedidos con filtros en la base: solo se traen las líneas de la página. */
export async function listOrdersPage(query: AdminOrderListQuery): Promise<AdminOrderPage<AdminOrder>> {
  const where = orderListConditions(query);
  const direction = query.dir === "asc" ? asc : desc;
  const [rows, [totals]] = await Promise.all([
    db.select().from(orders).where(where)
      .orderBy(direction(SORT_COLUMNS[query.sort]), desc(orders.id))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db.select({ total: count() }).from(orders).where(where),
  ]);
  return { items: await withLines(rows), total: totals?.total ?? 0, page: query.page, pageSize: query.pageSize };
}

/** Un pedido con sus líneas, para el detalle; null si no existe. */
export async function getOrderForAdmin(id: string): Promise<AdminOrder | null> {
  const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!order) return null;
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, id));
  return toAdminOrder(order, items);
}
