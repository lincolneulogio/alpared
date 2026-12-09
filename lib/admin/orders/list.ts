import { desc, inArray } from "drizzle-orm";

import { db } from "@/lib/db";
import { orderItems, orders } from "@/lib/db/schema/orders";
import { solesFromCents } from "@/lib/currency";

export async function listOrdersForAdmin() {
  const rows = await db.select().from(orders).orderBy(desc(orders.createdAt));
  const orderIds = rows.map((order) => order.id);
  const items = orderIds.length
    ? await db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds))
    : [];
  const itemsByOrder = new Map<string, typeof items>();
  for (const item of items) {
    const orderItemsForOrder = itemsByOrder.get(item.orderId) ?? [];
    orderItemsForOrder.push(item);
    itemsByOrder.set(item.orderId, orderItemsForOrder);
  }

  return rows.map((order) => ({
    id: order.id,
    number: order.number,
    status: order.status,
    dateISO: order.createdAt.toISOString().slice(0, 10),
    dateLabel: order.createdAt.toLocaleString("es-PE", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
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
    lines: (itemsByOrder.get(order.id) ?? []).map((item) => ({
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
  }));
}
