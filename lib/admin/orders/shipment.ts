import { eq } from "drizzle-orm";

import { orders } from "@/lib/db/schema/orders";
import { assertSupplierPurchasesRecorded } from "@/lib/admin/orders/common";
import type { LockedOrder } from "@/lib/admin/orders/current";
import { STATUS_LABEL, type ShipmentInput } from "@/lib/admin/orders/schemas";
import { orderStatusForShipmentStatus, planShipmentChange, planStatusChange } from "@/lib/orders/order-rules";
import type { DbTransaction } from "@/lib/orders/db-transaction";

/** Aplica un cambio de envío dentro de la transacción del pedido ya bloqueado. */
export async function applyShipmentChange(
  tx: DbTransaction,
  current: LockedOrder,
  orderId: string,
  shipment: ShipmentInput,
  notifyCustomer: boolean,
) {
  const shipmentPlan = planShipmentChange(current, shipment.status);
  const nextOrderStatus = orderStatusForShipmentStatus(current, shipment.status);
  const orderPlan = nextOrderStatus === current.status ? null : planStatusChange(current, nextOrderStatus);
  if (shipmentPlan.requireSupplierPurchases || orderPlan?.requireSupplierPurchases) {
    await assertSupplierPurchasesRecorded(tx, orderId);
  }
  const [updated] = await tx
    .update(orders)
    .set({
      shipmentCarrier: shipment.carrier || null,
      shipmentTracking: shipment.tracking || null,
      shipmentStatus: shipment.status,
      status: nextOrderStatus,
    })
    .where(eq(orders.id, orderId))
    .returning({
      id: orders.id,
      status: orders.status,
      shipmentCarrier: orders.shipmentCarrier,
      shipmentTracking: orders.shipmentTracking,
      shipmentStatus: orders.shipmentStatus,
    });

  const notification = current.shipmentStatus !== shipment.status || current.status !== nextOrderStatus || notifyCustomer
    ? {
        title: "Actualización de tu pedido",
        text: `Tu pedido ${current.number} está ${STATUS_LABEL[nextOrderStatus]}. Estado del envío: ${shipment.status}.${shipment.tracking ? ` Guía de seguimiento: ${shipment.tracking}.` : ""}`,
      }
    : null;
  return { updated, notification };
}
