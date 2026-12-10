import { eq } from "drizzle-orm";

import { orders } from "@/lib/db/schema/orders";
import { recordOrderAudit, type OrderActor } from "@/lib/admin/orders/common";
import { formatPEN } from "@/lib/currency";
import { assertLogisticsCostEditable } from "@/lib/orders/logistics-rules";
import { assertLogisticsEditable } from "@/lib/orders/order-rules";
import type { DbTransaction } from "@/lib/orders/db-transaction";

function label(cents: number | null): string {
  return cents === null ? "estimado" : formatPEN(cents / 100);
}

/** Corrige el flete real del pedido si su mes sigue abierto; devuelve `null` si no existe. */
export async function applyLogisticsCost(
  tx: DbTransaction,
  orderId: string,
  logisticsCostCents: number | null,
  actor: OrderActor,
) {
  const [current] = await tx
    .select({ number: orders.number, status: orders.status, paidAt: orders.paidAt, logisticsCostCents: orders.logisticsCostCents })
    .from(orders)
    .where(eq(orders.id, orderId))
    .for("update")
    .limit(1);
  if (!current) return null;
  assertLogisticsEditable(current);
  assertLogisticsCostEditable(current.paidAt);
  if (current.logisticsCostCents === logisticsCostCents) {
    return { id: orderId, logisticsCostCents };
  }

  const [order] = await tx
    .update(orders)
    .set({ logisticsCostCents })
    .where(eq(orders.id, orderId))
    .returning({ id: orders.id, logisticsCostCents: orders.logisticsCostCents });
  await recordOrderAudit(tx, actor,
    `Cambió el flete del pedido ${current.number} de ${label(current.logisticsCostCents)} a ${label(logisticsCostCents)}`);
  return order ?? null;
}
