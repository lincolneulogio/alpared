import { and, eq, isNull, sql } from "drizzle-orm";
import { ulid } from "ulid";

import { userNotifications, userPrefs } from "@/lib/db/schema/account";
import { coupons } from "@/lib/db/schema/commerce";
import { orderItems } from "@/lib/db/schema/orders";
import { InsufficientStockError } from "@/lib/orders/inventory";
import { OrderOperationError } from "@/lib/orders/order-rules";
import type { DbTransaction } from "@/lib/orders/db-transaction";

/** Traduce errores de dominio de pedidos a respuesta HTTP; null si no es uno de ellos. */
export function orderErrorResponse(error: unknown): Response | null {
  if (error instanceof OrderOperationError) {
    return Response.json({ error: error.message }, { status: error.statusCode });
  }
  if (error instanceof InsufficientStockError) {
    return Response.json({ error: error.message }, { status: 409 });
  }
  return null;
}

export async function assertSupplierPurchasesRecorded(tx: DbTransaction, orderId: string): Promise<void> {
  const [unrecorded] = await tx.select({ id: orderItems.id }).from(orderItems)
    .where(and(eq(orderItems.orderId, orderId), isNull(orderItems.supplierPurchasedAt))).limit(1);
  if (unrecorded) throw new OrderOperationError("Registra la compra de todas las líneas al proveedor antes de enviar el pedido.", 409);
}

export async function releaseCoupon(tx: DbTransaction, couponCode: string | null): Promise<void> {
  if (!couponCode) return;
  await tx.update(coupons).set({ usedCount: sql`greatest(${coupons.usedCount} - 1, 0)` })
    .where(sql`upper(${coupons.code}) = upper(${couponCode})`);
}

/** Crea la notificación en la cuenta del cliente, salvo que haya desactivado los avisos de estado. */
export async function notifyOrderCustomer(
  tx: DbTransaction,
  userId: string,
  orderId: string,
  notification: { title: string; text: string },
): Promise<void> {
  const [prefs] = await tx
    .select({ prefs: userPrefs.prefs })
    .from(userPrefs)
    .where(eq(userPrefs.userId, userId))
    .limit(1);
  const preferences = prefs?.prefs as Record<string, boolean> | undefined;
  if (preferences?.estado === false) return;
  await tx.insert(userNotifications).values({
    id: ulid(),
    userId,
    orderId,
    ...notification,
    type: "pedidos",
  });
}
