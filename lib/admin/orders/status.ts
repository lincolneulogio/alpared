import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { orders } from "@/lib/db/schema/orders";
import {
  assertSupplierPurchasesRecorded,
  notifyOrderCustomer,
  recordOrderAudit,
  type OrderActor,
} from "@/lib/admin/orders/common";
import { STATUS_LABEL, type StatusInput } from "@/lib/admin/orders/schemas";
import { commitOrderInventory, releaseOrderInventory, type LowStockChange } from "@/lib/orders/inventory";
import { planStatusChange, shipmentStatusForOrderStatus } from "@/lib/orders/order-rules";
import { minStockOf } from "@/lib/orders/stock-alerts";

/** Cambia el estado del pedido; devuelve `order: null` si no existe. */
export async function changeOrderStatus(input: StatusInput, actor: OrderActor) {
  return db.transaction(async (tx) => {
    const [current] = await tx
      .select({
        userId: orders.userId,
        status: orders.status,
        shipmentStatus: orders.shipmentStatus,
        number: orders.number,
        paymentStatus: orders.paymentStatus,
        sourcingStatus: orders.sourcingStatus,
        cardAttemptStatus: orders.cardAttemptStatus,
        depositCents: orders.depositCents,
        balanceStatus: orders.balanceStatus,
      })
      .from(orders)
      .where(eq(orders.id, input.id))
      .for("update")
      .limit(1);
    if (!current) return null;

    const nextStatus = input.status;
    const plan = planStatusChange(current, nextStatus);
    if (plan.requireSupplierPurchases) await assertSupplierPurchasesRecorded(tx, input.id);
    const nextShipmentStatus = shipmentStatusForOrderStatus(nextStatus);

    let lowStock: LowStockChange[] = [];
    if (plan.inventory === "release") {
      await releaseOrderInventory(tx, input.id, actor.name, plan.releaseReason);
    } else if (plan.inventory === "commit") {
      const committed = await commitOrderInventory(tx, input.id, actor.name, await minStockOf(tx));
      lowStock = committed.lowStock;
    }

    const [order] = await tx
      .update(orders)
      .set({
        status: nextStatus,
        ...(nextShipmentStatus ? { shipmentStatus: nextShipmentStatus } : {}),
      })
      .where(eq(orders.id, input.id))
      .returning({ id: orders.id, status: orders.status, shipmentStatus: orders.shipmentStatus });

    if (current.status !== nextStatus) {
      await recordOrderAudit(tx, actor,
        `Cambió el estado del pedido ${current.number} de «${STATUS_LABEL[current.status]}» a «${STATUS_LABEL[nextStatus]}»`);
    }
    if (current.userId && current.status !== nextStatus) {
      await notifyOrderCustomer(tx, current.userId, input.id, {
        title: "Actualización de tu pedido",
        text: `Tu pedido ${current.number} ahora está ${STATUS_LABEL[nextStatus]}.`,
      });
    }

    return { order: order ?? null, lowStock };
  });
}
