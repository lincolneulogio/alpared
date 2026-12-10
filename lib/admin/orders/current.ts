import { eq } from "drizzle-orm";

import { orders } from "@/lib/db/schema/orders";
import type { DbTransaction } from "@/lib/orders/db-transaction";

/** Bloquea y lee la fila del pedido con los campos que necesitan los cambios de pago/envío. */
export async function lockOrderForPatch(tx: DbTransaction, orderId: string) {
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
      shipmentCarrier: orders.shipmentCarrier,
      shipmentTracking: orders.shipmentTracking,
      sourcingStatus: orders.sourcingStatus,
      cardAttemptStatus: orders.cardAttemptStatus,
      paymentMethod: orders.paymentMethod,
      depositCents: orders.depositCents,
      balanceStatus: orders.balanceStatus,
      balanceReference: orders.balanceReference,
      totalCents: orders.totalCents,
    })
    .from(orders)
    .where(eq(orders.id, orderId))
    .for("update")
    .limit(1);
  return current;
}

export type LockedOrder = NonNullable<Awaited<ReturnType<typeof lockOrderForPatch>>>;
