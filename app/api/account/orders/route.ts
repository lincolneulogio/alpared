import { desc, eq, inArray } from "drizzle-orm";

import { db } from "@/lib/db";
import { orderItems, orders } from "@/lib/db/schema/orders";
import { claimGuestOrdersForUser } from "@/lib/orders/claim-guest-orders";
import { requireCustomerSession } from "../auth";
import { solesFromCents } from "@/lib/currency";
import { depositDeadline } from "@/lib/jobs/deposit-deadline";

export async function GET() {
  const { session, error } = await requireCustomerSession();
  if (error) return error;

  await claimGuestOrdersForUser(session.user.id);

  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, session.user.id))
    .orderBy(desc(orders.createdAt));

  const orderIds = rows.map((o) => o.id);
  const items =
    orderIds.length > 0
      ? await db
          .select()
          .from(orderItems)
          .where(
            orderIds.length === 1
              ? eq(orderItems.orderId, orderIds[0])
              : inArray(orderItems.orderId, orderIds),
          )
      : [];


  const itemsByOrder = new Map<string, typeof items>();
  for (const item of items) {
    const list = itemsByOrder.get(item.orderId) ?? [];
    list.push(item);
    itemsByOrder.set(item.orderId, list);
  }

  const result = rows.map((order) => ({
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
    shipping: solesFromCents(order.shippingCents),
    total: solesFromCents(order.totalCents),
    shippingMethod: order.shippingMethod,
    payment: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    sourcingStatus: order.sourcingStatus,
    cardAttemptStatus: order.cardAttemptStatus,
    paymentReference: order.paymentReference,
    hasPaymentReceipt: order.paymentReceiptKey !== null,
    depositDeadline: order.sourcingConfirmedAt && order.paymentMethod !== "efectivo" ? depositDeadline(order.sourcingConfirmedAt).toISOString() : null,
    paymentRejectReason: order.paymentRejectReason,
    paidAt: order.paidAt?.toISOString() ?? null,
    deposit: order.depositCents === null ? null : solesFromCents(order.depositCents),
    balanceStatus: order.balanceStatus,
    balanceReference: order.balanceReference,
    balancePaidAt: order.balancePaidAt?.toISOString() ?? null,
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
    })),
  }));

  return Response.json(result);
}
