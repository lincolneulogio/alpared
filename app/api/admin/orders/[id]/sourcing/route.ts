import { and, eq, inArray } from "drizzle-orm";
import { ulid } from "ulid";
import { z } from "zod";
import { UTApi } from "uploadthing/server";

import { getSiteStaffSession } from "@/lib/admin/server-auth";
import { db } from "@/lib/db";
import { userNotifications } from "@/lib/db/schema/account";
import { auditLog } from "@/lib/db/schema/audit";
import { products } from "@/lib/db/schema/catalog";
import { orderItems, orders } from "@/lib/db/schema/orders";
import { suppliers } from "@/lib/db/schema/suppliers";
import { sendAvailabilityConfirmedEmail } from "@/lib/orders/customer-mail";
import { registerSupplierPayment } from "@/lib/admin/orders/supplier-payments";
import { getFinanceSettings } from "@/lib/finance/store";
import { orderErrorResponse } from "@/lib/admin/orders/common";
import { logger } from "@/lib/logger";
import {
  SourcingRuleError,
  assertCanConfirmSourcing,
  assertCustomerDepositCoversSupplierAdvances,
  resolveSourcingAssignments,
} from "@/lib/orders/sourcing-rules";
import { invalidInput } from "@/lib/validations/errors";

/**
 * Abastecimiento de pedidos bajo pedido:
 * 1. GET: líneas del pedido con el productor y costo sugeridos desde la ficha del catálogo.
 * 2. POST: el equipo confirma con los productores; se copia productor y costo a
 *    cada línea, se estima el flete y el pedido queda listo para el adelanto.
 * 3. PATCH: pagos al productor en dos partes: anticipo tras el adelanto del
 *    cliente y saldo tras cobrar el saldo contra entrega.
 */

const confirmationInput = z.object({
  lines: z.array(z.object({
    itemId: z.string().min(1).max(128),
    supplierId: z.string().min(1).max(128),
    unitCostCents: z.number().int().positive().max(1_000_000_000),
  }).strict()).min(1).max(50),
  /** Flete y SENASA estimados del lote; se puede corregir después. */
  logisticsCostCents: z.number().int().min(0).max(1_000_000_000).optional(),
}).strict();

const utapi = new UTApi({ defaultKeyType: "customId" });

const purchaseInput = z.object({
  itemId: z.string().min(1).max(128),
  kind: z.enum(["advance", "balance"]),
  action: z.enum(["prepare", "complete"]),
  method: z.enum(["efectivo", "yape", "transferencia"]).optional(),
  destination: z.string().trim().max(200).optional(),
  reference: z.string().trim().max(120).optional(),
  receiptKey: z.string().trim().min(1).max(200).regex(/^supplier-payment-receipts\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+$/).optional(),
}).strict().superRefine((payment, ctx) => {
  if (payment.action === "prepare") {
    if (!payment.method) ctx.addIssue({ code: "custom", path: ["method"], message: "Selecciona el medio de pago." });
    if (payment.method !== "efectivo" && !payment.destination?.trim()) {
      ctx.addIssue({ code: "custom", path: ["destination"], message: "Ingresa la cuenta o número de destino." });
    }
  }
});

function ruleErrorResponse(error: unknown): Response {
  if (error instanceof SourcingRuleError) return Response.json({ error: error.message }, { status: error.statusCode });
  const orderError = orderErrorResponse(error);
  if (orderError) return orderError;
  throw error;
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const { error } = await getSiteStaffSession({ module: "orders" });
  if (error) return error;
  const { id } = await params;
  const [order] = await db.select({
    sourcingStatus: orders.sourcingStatus,
    paymentStatus: orders.paymentStatus,
    balanceStatus: orders.balanceStatus,
    depositCents: orders.depositCents,
    totalCents: orders.totalCents,
    logisticsCostCents: orders.logisticsCostCents,
  })
    .from(orders).where(eq(orders.id, id)).limit(1);
  if (!order) return Response.json({ error: "Pedido no encontrado" }, { status: 404 });

  const lines = await db.select({
    id: orderItems.id,
    productId: orderItems.productId,
    productName: orderItems.productName,
    variantName: orderItems.variantName,
    quantity: orderItems.quantity,
    supplierName: orderItems.supplierName,
    supplierUnitCostCents: orderItems.supplierUnitCostCents,
    supplierPurchasedAt: orderItems.supplierPurchasedAt,
    supplierAdvancePreparedAt: orderItems.supplierAdvancePreparedAt,
    supplierAdvanceMethod: orderItems.supplierAdvanceMethod,
    supplierAdvanceDestination: orderItems.supplierAdvanceDestination,
    supplierAdvanceReference: orderItems.supplierAdvanceReference,
    supplierAdvanceReceiptKey: orderItems.supplierAdvanceReceiptKey,
    supplierBalancePaidAt: orderItems.supplierBalancePaidAt,
    supplierBalancePreparedAt: orderItems.supplierBalancePreparedAt,
    supplierBalanceMethod: orderItems.supplierBalanceMethod,
    supplierBalanceDestination: orderItems.supplierBalanceDestination,
    supplierBalanceReference: orderItems.supplierBalanceReference,
    supplierBalanceReceiptKey: orderItems.supplierBalanceReceiptKey,
  }).from(orderItems).where(eq(orderItems.orderId, id));

  const receiptKeys = [...new Set(lines.flatMap((line) => [line.supplierAdvanceReceiptKey, line.supplierBalanceReceiptKey].filter((key): key is string => Boolean(key))))];
  const receiptUrls = new Map<string, string>();
  if (receiptKeys.length > 0) {
    try {
      const signedReceipts = await Promise.all(receiptKeys.map(async (key) => [key, (await utapi.generateSignedURL(key, { expiresIn: "1h" })).ufsUrl] as const));
      for (const [key, url] of signedReceipts) receiptUrls.set(key, url);
    } catch (cause) {
      logger.error(cause instanceof Error ? cause.message : String(cause));
    }
  }
  const linesWithReceipts = lines.map(({ supplierAdvanceReceiptKey, supplierBalanceReceiptKey, ...line }) => ({
    ...line,
    supplierAdvanceReceiptUrl: supplierAdvanceReceiptKey ? receiptUrls.get(supplierAdvanceReceiptKey) ?? null : null,
    supplierBalanceReceiptUrl: supplierBalanceReceiptKey ? receiptUrls.get(supplierBalanceReceiptKey) ?? null : null,
  }));

  const productIds = [...new Set(lines.map((line) => line.productId))];
  const defaults = productIds.length
    ? await db.select({ productId: products.id, supplierId: products.supplierId, costPriceCents: products.costPriceCents })
      .from(products).where(inArray(products.id, productIds))
    : [];
  const activeSuppliers = await db.select({ id: suppliers.id, name: suppliers.name })
    .from(suppliers).where(eq(suppliers.isActive, true)).orderBy(suppliers.name);
  const { logisticsPerAnimalCents } = await getFinanceSettings();

  return Response.json({ ...order, lines: linesWithReceipts, defaults, suppliers: activeSuppliers, logisticsPerAnimalCents }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const { session, error } = await getSiteStaffSession({ module: "orders" });
  if (error) return error;
  const parsed = confirmationInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidInput(parsed.error);
  const { id } = await params;

  let confirmed: typeof orders.$inferSelect | null;
  try {
    confirmed = await db.transaction(async (tx) => {
      const [order] = await tx.select().from(orders).where(eq(orders.id, id)).for("update").limit(1);
      if (!order) return null;
      assertCanConfirmSourcing(order);

      const lines = await tx.select({ id: orderItems.id, productId: orderItems.productId, quantity: orderItems.quantity })
        .from(orderItems).where(eq(orderItems.orderId, id)).for("update");
      const supplierIds = [...new Set(parsed.data.lines.map((line) => line.supplierId))];
      const activeSuppliers = await tx.select({ id: suppliers.id, name: suppliers.name })
        .from(suppliers).where(and(inArray(suppliers.id, supplierIds), eq(suppliers.isActive, true))).for("share");
      const resolved = resolveSourcingAssignments(lines, parsed.data.lines, activeSuppliers);
      const quantities = new Map(lines.map((line) => [line.id, line.quantity]));
      assertCustomerDepositCoversSupplierAdvances(order.totalCents, resolved.map((line) => ({
        unitCostCents: line.unitCostCents,
        quantity: quantities.get(line.itemId) ?? 0,
      })));

      for (const line of resolved) {
        await tx.update(orderItems).set({
          supplierId: line.supplierId,
          supplierName: line.supplierName,
          supplierUnitCostCents: line.unitCostCents,
        }).where(eq(orderItems.id, line.itemId));
      }
      await tx.update(orders).set({
        sourcingStatus: "confirmado",
        ...(parsed.data.logisticsCostCents === undefined ? {} : { logisticsCostCents: parsed.data.logisticsCostCents }),
      }).where(eq(orders.id, id));
      await tx.insert(auditLog).values({
        id: ulid(), actorId: session.user.id, actorName: session.user.name,
        action: `Confirmó con los productores la disponibilidad y el total del pedido ${order.number}`,
        module: "Pedidos",
      });
      if (order.userId) {
        await tx.insert(userNotifications).values({
          id: ulid(), userId: order.userId, orderId: id, title: "Disponibilidad confirmada",
          text: `La disponibilidad y el total de ${order.number} están confirmados. Ya puedes pagar el adelanto del 50 %.`,
          type: "pedidos", href: `/mi-cuenta/pedidos/${id}`,
        });
      }
      return order;
    });
  } catch (cause) {
    return ruleErrorResponse(cause);
  }
  if (!confirmed) return Response.json({ error: "Pedido no encontrado" }, { status: 404 });

  await sendAvailabilityConfirmedEmail({
    number: confirmed.number,
    buyerName: confirmed.buyerName,
    buyerEmail: confirmed.buyerEmail,
    totalCents: confirmed.totalCents,
    paymentStatus: confirmed.paymentStatus,
    depositCents: confirmed.depositCents,
    accessPath: `/mi-cuenta/pedidos/${id}`,
  });
  return Response.json({ ok: true });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const { session, error } = await getSiteStaffSession({ module: "orders" });
  if (error) return error;
  const parsed = purchaseInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidInput(parsed.error);
  const { id } = await params;

  try {
    const actor = { id: session.user.id, name: session.user.name };
    const found = await registerSupplierPayment(id, parsed.data, actor);
    if (!found) return Response.json({ error: "Pedido no encontrado." }, { status: 404 });
  } catch (cause) {
    return ruleErrorResponse(cause);
  }
  return Response.json({ ok: true });
}
