import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { orders } from "@/lib/db/schema/orders";
import {
  assertSupplierPurchasesRecorded,
  notifyOrderCustomer,
  releaseCoupon,
} from "@/lib/admin/orders/common";
import { STATUS_LABEL, type StatusInput } from "@/lib/admin/orders/schemas";
import { commitOrderInventory, releaseOrderInventory, type LowStockChange } from "@/lib/orders/inventory";
import { planStatusChange } from "@/lib/orders/order-rules";
import { minStockOf } from "@/lib/orders/stock-alerts";

/** Cambia el estado del pedido; devuelve `order: null` si no existe. */
export async function changeOrderStatus(input: StatusInput, actor: string) {
  return db.transaction(async (tx) => {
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
      .where(eq(orders.id, input.id))
      .for("update")
      .limit(1);
    if (!current) return null;

    const nextStatus = input.status;
    const plan = planStatusChange(current, nextStatus);
    if (plan.releaseCoupon) await releaseCoupon(tx, current.couponCode);
    if (plan.requireSupplierPurchases) await assertSupplierPurchasesRecorded(tx, input.id);

    let lowStock: LowStockChange[] = [];
    if (plan.inventory === "release") {
      await releaseOrderInventory(tx, input.id, actor, plan.releaseReason);
    } else if (plan.inventory === "commit") {
      const committed = await commitOrderInventory(tx, input.id, actor, await minStockOf(tx));
      lowStock = committed.lowStock;
    }

    const [order] = await tx
      .update(orders)
      .set({ status: nextStatus })
      .where(eq(orders.id, input.id))
      .returning({ id: orders.id, status: orders.status });

    if (current.userId && current.status !== nextStatus) {
      await notifyOrderCustomer(tx, current.userId, input.id, {
        title: "Actualización de tu pedido",
        text: `Tu pedido ${current.number} ahora está ${STATUS_LABEL[nextStatus]}.`,
      });
    }

    return { order: order ?? null, lowStock };
  });
}
