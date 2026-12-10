import { and, eq, inArray } from "drizzle-orm";
import { ulid } from "ulid";
import { UTApi } from "uploadthing/server";

import { recordOrderAudit, type OrderActor } from "@/lib/admin/orders/common";
import type { SourcingConfirmationInput } from "@/lib/admin/orders/sourcing-schemas";
import { db } from "@/lib/db";
import { userNotifications } from "@/lib/db/schema/account";
import { products } from "@/lib/db/schema/catalog";
import { orderItems, orders } from "@/lib/db/schema/orders";
import { suppliers } from "@/lib/db/schema/suppliers";
import { getFinanceSettings } from "@/lib/finance/store";
import { logger } from "@/lib/logger";
import {
  assertCanConfirmSourcing,
  assertCustomerDepositCoversSupplierAdvances,
  resolveSourcingAssignments,
} from "@/lib/orders/sourcing-rules";

/**
 * Abastecimiento de pedidos bajo pedido: el equipo confirma con los productores
 * el costo de cada línea antes de que el cliente pague el adelanto.
 */

const utapi = new UTApi({ defaultKeyType: "customId" });

/** URLs firmadas (1 h) de los comprobantes; si UploadThing falla, el resto de la vista sigue disponible. */
async function signReceiptUrls(keys: readonly string[]): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  if (keys.length === 0) return urls;
  try {
    const signed = await Promise.all(keys.map(async (key) => [key, (await utapi.generateSignedURL(key, { expiresIn: "1h" })).ufsUrl] as const));
    for (const [key, url] of signed) urls.set(key, url);
  } catch (cause) {
    logger.error(cause instanceof Error ? cause.message : String(cause));
  }
  return urls;
}

async function loadSourcingLines(orderId: string) {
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
  }).from(orderItems).where(eq(orderItems.orderId, orderId));

  const keys = [...new Set(lines.flatMap((line) => [line.supplierAdvanceReceiptKey, line.supplierBalanceReceiptKey]).filter((key): key is string => Boolean(key)))];
  const urls = await signReceiptUrls(keys);
  return lines.map(({ supplierAdvanceReceiptKey, supplierBalanceReceiptKey, ...line }) => ({
    ...line,
    supplierAdvanceReceiptUrl: supplierAdvanceReceiptKey ? urls.get(supplierAdvanceReceiptKey) ?? null : null,
    supplierBalanceReceiptUrl: supplierBalanceReceiptKey ? urls.get(supplierBalanceReceiptKey) ?? null : null,
  }));
}

/** Vista de abastecimiento: líneas, productor y costo sugeridos desde la ficha, y productores activos. Null si no existe. */
export async function getSourcingOverview(orderId: string) {
  const [order] = await db.select({
    sourcingStatus: orders.sourcingStatus,
    paymentStatus: orders.paymentStatus,
    balanceStatus: orders.balanceStatus,
    depositCents: orders.depositCents,
    totalCents: orders.totalCents,
    logisticsCostCents: orders.logisticsCostCents,
  }).from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order) return null;

  const lines = await loadSourcingLines(orderId);
  const productIds = [...new Set(lines.map((line) => line.productId))];
  const [defaults, activeSuppliers, { logisticsPerAnimalCents }] = await Promise.all([
    productIds.length
      ? db.select({ productId: products.id, supplierId: products.supplierId, costPriceCents: products.costPriceCents })
        .from(products).where(inArray(products.id, productIds))
      : Promise.resolve([]),
    db.select({ id: suppliers.id, name: suppliers.name }).from(suppliers).where(eq(suppliers.isActive, true)).orderBy(suppliers.name),
    getFinanceSettings(),
  ]);

  return { ...order, lines, defaults, suppliers: activeSuppliers, logisticsPerAnimalCents };
}

export type ConfirmedSourcingOrder = typeof orders.$inferSelect;

/**
 * Copia productor y costo a cada línea, guarda el flete estimado y avisa al
 * cliente que ya puede pagar el adelanto. Null si el pedido no existe.
 */
export async function confirmSourcing(
  orderId: string,
  input: SourcingConfirmationInput,
  actor: OrderActor,
): Promise<ConfirmedSourcingOrder | null> {
  return db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update").limit(1);
    if (!order) return null;
    assertCanConfirmSourcing(order);

    const lines = await tx.select({ id: orderItems.id, productId: orderItems.productId, quantity: orderItems.quantity })
      .from(orderItems).where(eq(orderItems.orderId, orderId)).for("update");
    const supplierIds = [...new Set(input.lines.map((line) => line.supplierId))];
    const activeSuppliers = await tx.select({ id: suppliers.id, name: suppliers.name })
      .from(suppliers).where(and(inArray(suppliers.id, supplierIds), eq(suppliers.isActive, true))).for("share");
    const resolved = resolveSourcingAssignments(lines, input.lines, activeSuppliers);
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
      sourcingConfirmedAt: new Date(),
      depositRemindersSent: 0,
      ...(input.logisticsCostCents === undefined ? {} : { logisticsCostCents: input.logisticsCostCents }),
    }).where(eq(orders.id, orderId));
    await recordOrderAudit(tx, actor, `Confirmó con los productores la disponibilidad y el total del pedido ${order.number}`);
    if (order.userId) {
      // Aviso imprescindible para pagar: no depende de las preferencias de notificación.
      await tx.insert(userNotifications).values({
        id: ulid(), userId: order.userId, orderId, title: "Disponibilidad confirmada",
        text: `La disponibilidad y el total de ${order.number} están confirmados. Ya puedes pagar el adelanto del 50 %.`,
        type: "pedidos", href: `/mi-cuenta/pedidos/${orderId}`,
      });
    }
    return order;
  });
}
