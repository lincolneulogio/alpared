import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { ulid } from "ulid";
import { z } from "zod";

import { db } from "@/lib/db";
import { userNotifications, userPrefs } from "@/lib/db/schema/account";
import { coupons } from "@/lib/db/schema/commerce";
import { sendConfiguredAdminAlert } from "@/lib/site/alerts";
import { orderItems, orders } from "@/lib/db/schema/orders";
import { solesFromCents } from "@/lib/currency";
import { getSiteStaffSession, requireSiteStaff as checkStaffAccess } from "@/app/api/admin/site/auth";
import { issueFiscalDocument } from "@/lib/orders/fiscal";
import { sendPaymentResultEmail, sendShipmentEmail } from "@/lib/orders/customer-mail";
import {
  commitOrderInventory,
  InsufficientStockError,
  releaseOrderInventory,
  type LowStockChange,
  type StockShortage,
} from "@/lib/orders/inventory";
import { minStockOf, notifyLowStock, notifyStockShortages } from "@/lib/orders/stock-alerts";
import {
  OrderOperationError,
  planPaymentChange,
  planShipmentChange,
  planStatusChange,
} from "@/lib/orders/order-rules";
import type { DbTransaction } from "@/lib/orders/db-transaction";

const statusInput = z.object({
  id: z.string().min(1),
  status: z.enum(["pendiente", "confirmado", "preparando", "en-camino", "entregado", "cancelado"]),
}).strict();

const paymentInput = z.object({
  status: z.enum(["pendiente", "confirmado", "rechazado", "reembolso"]).optional(),
  reference: z.string().trim().max(120).optional(),
  rejectReason: z.string().trim().max(500).optional(),
}).strict().refine((payment) => payment.status !== undefined || payment.reference !== undefined);

const shipmentInput = z.object({
  carrier: z.string().trim().max(120),
  tracking: z.string().trim().max(120),
  status: z.enum(["pendiente", "preparando", "en-ruta", "entregado", "incidencia"]),
}).strict();

const orderPatchInput = z.union([
  z.object({ id: z.string().min(1), payment: paymentInput }).strict(),
  z.object({ id: z.string().min(1), shipment: shipmentInput, notifyCustomer: z.boolean().default(false) }).strict(),
  z.object({ id: z.string().min(1), internalNotes: z.string().trim().max(5000) }).strict(),
]);

const STATUS_LABEL: Record<z.infer<typeof statusInput>["status"], string> = {
  pendiente: "pendiente de pago",
  confirmado: "confirmado",
  preparando: "en preparación",
  "en-camino": "en camino",
  entregado: "entregado",
  cancelado: "cancelado",
};

function isOrderError(error: unknown): error is InsufficientStockError | OrderOperationError {
  return error instanceof InsufficientStockError || error instanceof OrderOperationError;
}

function orderErrorStatus(error: InsufficientStockError | OrderOperationError) {
  return error instanceof OrderOperationError ? error.statusCode : 409;
}

async function assertSupplierPurchasesRecorded(tx: DbTransaction, orderId: string) {
  const [unrecorded] = await tx.select({ id: orderItems.id }).from(orderItems)
    .where(and(eq(orderItems.orderId, orderId), isNull(orderItems.supplierPurchasedAt))).limit(1);
  if (unrecorded) throw new OrderOperationError("Registra la compra de todas las líneas al proveedor antes de enviar el pedido.", 409);
}

async function releaseCoupon(tx: DbTransaction, couponCode: string | null) {
  if (!couponCode) return;
  await tx.update(coupons).set({ usedCount: sql`greatest(${coupons.usedCount} - 1, 0)` })
    .where(sql`upper(${coupons.code}) = upper(${couponCode})`);
}

async function requireSiteStaff() {
  return checkStaffAccess({ module: "orders" });
}

export async function GET() {
  const authError = await requireSiteStaff();
  if (authError) return authError;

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

  return Response.json(rows.map((order) => ({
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
    })),
  })));
}

export async function PUT(request: Request) {
  const access = await getSiteStaffSession({ module: "orders" });
  if (access.error) return access.error;
  const actor = access.session.user.name || access.session.user.email;

  const parsed = statusInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Datos inválidos" }, { status: 400 });
  }

  try {
    const updated = await db.transaction(async (tx) => {
      const [current] = await tx
        .select({
          userId: orders.userId,
          status: orders.status,
          number: orders.number,
          paymentStatus: orders.paymentStatus,
          sourcingStatus: orders.sourcingStatus,
          cardAttemptStatus: orders.cardAttemptStatus,
          couponCode: orders.couponCode,
        })
        .from(orders)
        .where(eq(orders.id, parsed.data.id))
        .for("update")
        .limit(1);
      if (!current) return null;

      const nextStatus = parsed.data.status;
      const plan = planStatusChange(current, nextStatus);
      if (plan.releaseCoupon) await releaseCoupon(tx, current.couponCode);
      if (plan.requireSupplierPurchases) await assertSupplierPurchasesRecorded(tx, parsed.data.id);

      let lowStock: LowStockChange[] = [];
      if (plan.inventory === "release") {
        await releaseOrderInventory(tx, parsed.data.id, actor, plan.releaseReason);
      } else if (plan.inventory === "commit") {
        const committed = await commitOrderInventory(tx, parsed.data.id, actor, await minStockOf(tx));
        lowStock = committed.lowStock;
      }

      const [order] = await tx
        .update(orders)
        .set({ status: nextStatus })
        .where(eq(orders.id, parsed.data.id))
        .returning({ id: orders.id, status: orders.status });

      if (current.userId && current.status !== nextStatus) {
        const [prefs] = await tx
          .select({ prefs: userPrefs.prefs })
          .from(userPrefs)
          .where(eq(userPrefs.userId, current.userId))
          .limit(1);
        const preferences = prefs?.prefs as Record<string, boolean> | undefined;
        if (preferences?.estado !== false) {
          await tx.insert(userNotifications).values({
            id: ulid(),
            userId: current.userId,
            orderId: parsed.data.id,
            title: "Actualización de tu pedido",
            text: `Tu pedido ${current.number} ahora está ${STATUS_LABEL[nextStatus]}.`,
            type: "pedidos",
          });
        }
      }

      return { order: order ?? null, lowStock };
    });

    if (!updated?.order) return Response.json({ error: "Pedido no encontrado" }, { status: 404 });
    await notifyLowStock(updated.lowStock);
    return Response.json(updated.order);
  } catch (error) {
    if (isOrderError(error)) {
      return Response.json({ error: error.message }, { status: orderErrorStatus(error) });
    }
    throw error;
  }
}

export async function PATCH(request: Request) {
  const access = await getSiteStaffSession({ module: "orders" });
  if (access.error) return access.error;
  const actor = access.session.user.name || access.session.user.email;

  const parsed = orderPatchInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Datos inválidos", details: parsed.error.flatten() }, { status: 400 });
  }

  let paymentStatusChanged = false;
  let lowStock: LowStockChange[] = [];
  let shortages: StockShortage[] = [];
  let result: { error: string } | Record<string, unknown> | null = null;
  try {
    result = await db.transaction(async (tx) => {
    if ("internalNotes" in parsed.data) {
      const [order] = await tx
        .update(orders)
        .set({ internalNotes: parsed.data.internalNotes })
        .where(eq(orders.id, parsed.data.id))
        .returning({ id: orders.id, internalNotes: orders.internalNotes });
      return order ?? null;
    }

    const [current] = await tx
      .select({
        userId: orders.userId,
        number: orders.number,
        status: orders.status,
        paymentStatus: orders.paymentStatus,
        paymentReference: orders.paymentReference,
        paymentRejectReason: orders.paymentRejectReason,
        paidAt: orders.paidAt,
        shipmentStatus: orders.shipmentStatus,
        sourcingStatus: orders.sourcingStatus,
        cardAttemptStatus: orders.cardAttemptStatus,
        paymentMethod: orders.paymentMethod,
        couponCode: orders.couponCode,
      })
      .from(orders)
      .where(eq(orders.id, parsed.data.id))
      .for("update")
      .limit(1);
    if (!current) return null;

    let notification: { title: string; text: string } | null = null;
    let updated;

    if ("payment" in parsed.data) {
      const payment = parsed.data.payment;
      const plan = planPaymentChange(current, payment);
      const paymentChanges = plan.changes;
      const nextStatus = plan.nextStatus;
      let stockNote = "";

      if (plan.inventory === "commit") {
        const committed = await commitOrderInventory(tx, parsed.data.id, actor, await minStockOf(tx), {
          allowShortage: current.sourcingStatus !== null,
        });
        lowStock = committed.lowStock;
        shortages = committed.shortages;
        if (current.sourcingStatus === null) stockNote = " El stock de los artículos ya fue descontado.";
      } else if (plan.inventory === "release") {
        const released = await releaseOrderInventory(tx, parsed.data.id, actor, plan.releaseReason);
        if (released && current.sourcingStatus === null) stockNote = " Las unidades volvieron al inventario.";
      }
      if (plan.releaseCoupon) await releaseCoupon(tx, current.couponCode);

      const [order] = await tx
        .update(orders)
        .set({
          status: nextStatus,
          paymentStatus: payment.status ?? current.paymentStatus,
          paymentReference: payment.reference === undefined
            ? current.paymentReference
            : payment.reference || null,
          paymentRejectReason: payment.status === undefined
            ? current.paymentRejectReason
            : payment.status === "rechazado"
              ? payment.rejectReason ?? current.paymentRejectReason
              : null,
          paidAt: payment.status === undefined
            ? current.paidAt
            : payment.status === "confirmado"
              ? current.paymentStatus === "confirmado" ? current.paidAt : new Date()
              : payment.status === "reembolso" ? current.paidAt : null,
        })
        .where(eq(orders.id, parsed.data.id))
        .returning({
          id: orders.id,
          status: orders.status,
          paymentStatus: orders.paymentStatus,
          paymentReference: orders.paymentReference,
          paymentRejectReason: orders.paymentRejectReason,
          paidAt: orders.paidAt,
        });
      updated = order;
      if (plan.issueFiscalDocument) await issueFiscalDocument(tx, parsed.data.id);

      if (paymentChanges && payment.status) {
        paymentStatusChanged = true;
        const label = {
          pendiente: "pendiente de revisión",
          confirmado: "confirmado",
          rechazado: "rechazado",
          reembolso: "reembolsado",
        }[payment.status];
        notification = {
          title: "Pago actualizado",
          text: `El pago de tu pedido ${current.number} fue ${label}.${stockNote}`,
        };
      }
    } else {
      const { shipment, notifyCustomer } = parsed.data;
      if (planShipmentChange(current, shipment.status).requireSupplierPurchases) {
        await assertSupplierPurchasesRecorded(tx, parsed.data.id);
      }
      const [order] = await tx
        .update(orders)
        .set({
          shipmentCarrier: shipment.carrier || null,
          shipmentTracking: shipment.tracking || null,
          shipmentStatus: shipment.status,
        })
        .where(eq(orders.id, parsed.data.id))
        .returning({
          id: orders.id,
          shipmentCarrier: orders.shipmentCarrier,
          shipmentTracking: orders.shipmentTracking,
          shipmentStatus: orders.shipmentStatus,
        });
      updated = order;

      if (current.shipmentStatus !== shipment.status || notifyCustomer) {
        const trackingMessage = shipment.tracking ? ` Guía de seguimiento: ${shipment.tracking}.` : "";
        notification = {
          title: "Actualización de envío",
          text: `Tu pedido ${current.number}: ${shipment.status}.${trackingMessage}`,
        };
      }
    }

    if (current.userId && notification) {
      const [prefs] = await tx
        .select({ prefs: userPrefs.prefs })
        .from(userPrefs)
        .where(eq(userPrefs.userId, current.userId))
        .limit(1);
      const preferences = prefs?.prefs as Record<string, boolean> | undefined;
      if (preferences?.estado !== false) {
        await tx.insert(userNotifications).values({
          id: ulid(),
          userId: current.userId,
          orderId: parsed.data.id,
          ...notification,
          type: "pedidos",
        });
      }
    }

    return updated ?? null;
    });
  } catch (error) {
    if (isOrderError(error)) {
      return Response.json({ error: error.message }, { status: orderErrorStatus(error) });
    }
    throw error;
  }

  if (!result) return Response.json({ error: "Pedido no encontrado" }, { status: 404 });
  if ("error" in result) return Response.json({ error: result.error }, { status: 409 });
  await notifyLowStock(lowStock);
  const [mailed] = await db.select().from(orders).where(eq(orders.id, parsed.data.id)).limit(1);
  if (mailed) await notifyStockShortages(mailed.number, shortages);
  if (mailed && "payment" in parsed.data && paymentStatusChanged && parsed.data.payment.status && parsed.data.payment.status !== "pendiente") {
    await sendPaymentResultEmail({
      number: mailed.number,
      buyerName: mailed.buyerName,
      buyerEmail: mailed.buyerEmail,
      totalCents: mailed.totalCents,
      paymentStatus: mailed.paymentStatus,
      isSourcingOrder: mailed.sourcingStatus !== null,
      accessPath: `/mi-cuenta/pedidos/${mailed.id}`,
    });
  }
  if (mailed && "shipment" in parsed.data && (parsed.data.notifyCustomer || parsed.data.shipment.tracking)) {
    await sendShipmentEmail({
      number: mailed.number,
      buyerName: mailed.buyerName,
      buyerEmail: mailed.buyerEmail,
      totalCents: mailed.totalCents,
      paymentStatus: mailed.paymentStatus,
      shipmentCarrier: mailed.shipmentCarrier,
      shipmentTracking: mailed.shipmentTracking,
      accessPath: `/mi-cuenta/pedidos/${mailed.id}`,
    });
  }
  if ("payment" in parsed.data && paymentStatusChanged) {
    await sendConfiguredAdminAlert(
      "payments",
      `Pago actualizado del pedido ${parsed.data.id}`,
      [
        `Pedido: ${parsed.data.id}`,
        `Estado del pago: ${parsed.data.payment.status}`,
        parsed.data.payment.reference ? `Referencia: ${parsed.data.payment.reference}` : "",
        parsed.data.payment.rejectReason ? `Motivo de rechazo: ${parsed.data.payment.rejectReason}` : "",
      ].filter(Boolean).join("\n"),
    );
  }
  return Response.json(result);
}
