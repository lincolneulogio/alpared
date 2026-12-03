import { eq } from "drizzle-orm";

import { orders } from "@/lib/db/schema/orders";
import { assertSupplierPurchasesRecorded } from "@/lib/admin/orders/common";
import type { LockedOrder } from "@/lib/admin/orders/current";
import type { ShipmentInput } from "@/lib/admin/orders/schemas";
import { planShipmentChange } from "@/lib/orders/order-rules";
import type { DbTransaction } from "@/lib/orders/db-transaction";

/** Aplica un cambio de envío dentro de la transacción del pedido ya bloqueado. */
export async function applyShipmentChange(
  tx: DbTransaction,
  current: LockedOrder,
  orderId: string,
  shipment: ShipmentInput,
  notifyCustomer: boolean,
) {
  if (planShipmentChange(current, shipment.status).requireSupplierPurchases) {
    await assertSupplierPurchasesRecorded(tx, orderId);
  }
  const [updated] = await tx
    .update(orders)
    .set({
      shipmentCarrier: shipment.carrier || null,
      shipmentTracking: shipment.tracking || null,
      shipmentStatus: shipment.status,
    })
    .where(eq(orders.id, orderId))
    .returning({
      id: orders.id,
      shipmentCarrier: orders.shipmentCarrier,
      shipmentTracking: orders.shipmentTracking,
      shipmentStatus: orders.shipmentStatus,
    });

  const notification = current.shipmentStatus !== shipment.status || notifyCustomer
    ? {
        title: "Actualización de envío",
        text: `Tu pedido ${current.number}: ${shipment.status}.${shipment.tracking ? ` Guía de seguimiento: ${shipment.tracking}.` : ""}`,
      }
    : null;
  return { updated, notification };
}
