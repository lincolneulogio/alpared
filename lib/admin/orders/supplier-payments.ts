import { and, eq } from "drizzle-orm";
import { ulid } from "ulid";

import { db } from "@/lib/db";
import { auditLog } from "@/lib/db/schema/audit";
import { orderItems, orders } from "@/lib/db/schema/orders";
import { assertCanPaySupplierBalance } from "@/lib/orders/balance-rules";
import { assertCanRegisterPurchase } from "@/lib/orders/sourcing-rules";

export type SupplierPaymentKind = "advance" | "balance";

const ACTION_LABEL: Record<SupplierPaymentKind, string> = {
  advance: "el anticipo (50 %)",
  balance: "el saldo (50 %)",
};

/**
 * Registra un pago al productor de una línea: el anticipo tras el adelanto
 * del cliente, o el saldo tras cobrar el saldo contra entrega.
 * Devuelve false si el pedido o la línea no existen.
 */
export async function registerSupplierPayment(
  orderId: string,
  itemId: string,
  kind: SupplierPaymentKind,
  actor: { id: string; name: string },
): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update").limit(1);
    if (!order) return false;
    const [line] = await tx.select().from(orderItems)
      .where(and(eq(orderItems.orderId, orderId), eq(orderItems.id, itemId))).for("update").limit(1);
    if (!line) return false;
    if (kind === "advance") {
      assertCanRegisterPurchase(order, line);
      await tx.update(orderItems).set({ supplierPurchasedAt: new Date() }).where(eq(orderItems.id, line.id));
    } else {
      assertCanPaySupplierBalance(order, line);
      await tx.update(orderItems).set({ supplierBalancePaidAt: new Date() }).where(eq(orderItems.id, line.id));
    }
    await tx.insert(auditLog).values({
      id: ulid(), actorId: actor.id, actorName: actor.name,
      action: `Registró ${ACTION_LABEL[kind]} al productor ${line.supplierName ?? ""} por ${line.productName} del pedido ${order.number}`,
      module: "Pedidos",
    });
    return true;
  });
}
