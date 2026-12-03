import { eq } from "drizzle-orm";

import { orders } from "@/lib/db/schema/orders";
import { releaseCoupon } from "@/lib/admin/orders/common";
import type { LockedOrder } from "@/lib/admin/orders/current";
import type { PaymentInput } from "@/lib/admin/orders/schemas";
import { issueFiscalDocument } from "@/lib/orders/fiscal";
import {
  commitOrderInventory,
  releaseOrderInventory,
  type LowStockChange,
  type StockShortage,
} from "@/lib/orders/inventory";
import { planPaymentChange } from "@/lib/orders/order-rules";
import { minStockOf } from "@/lib/orders/stock-alerts";
import type { DbTransaction } from "@/lib/orders/db-transaction";

const PAYMENT_LABEL = {
  pendiente: "pendiente de revisión",
  confirmado: "confirmado",
  rechazado: "rechazado",
  reembolso: "reembolsado",
} as const;

/** Aplica un cambio de pago dentro de la transacción del pedido ya bloqueado. */
export async function applyPaymentChange(
  tx: DbTransaction,
  current: LockedOrder,
  orderId: string,
  payment: PaymentInput,
  actor: string,
) {
  const plan = planPaymentChange(current, payment);
  let lowStock: LowStockChange[] = [];
  let shortages: StockShortage[] = [];
  let stockNote = "";

  if (plan.inventory === "commit") {
    const committed = await commitOrderInventory(tx, orderId, actor, await minStockOf(tx), {
      allowShortage: current.sourcingStatus !== null,
    });
    lowStock = committed.lowStock;
    shortages = committed.shortages;
    if (current.sourcingStatus === null) stockNote = " El stock de los artículos ya fue descontado.";
  } else if (plan.inventory === "release") {
    const released = await releaseOrderInventory(tx, orderId, actor, plan.releaseReason);
    if (released && current.sourcingStatus === null) stockNote = " Las unidades volvieron al inventario.";
  }
  if (plan.releaseCoupon) await releaseCoupon(tx, current.couponCode);

  const [updated] = await tx
    .update(orders)
    .set({
      status: plan.nextStatus,
      paymentStatus: payment.status ?? current.paymentStatus,
      paymentReference: payment.reference === undefined
        ? current.paymentReference
        : payment.reference || null,
      paymentRejectReason: payment.status === undefined
        ? current.paymentRejectReason
        : payment.status === "rechazado"
          ? payment.rejectReason ?? current.paymentRejectReason
          : null,
      paidAt: payment.status === undefined
        ? current.paidAt
        : payment.status === "confirmado"
          ? current.paymentStatus === "confirmado" ? current.paidAt : new Date()
          : payment.status === "reembolso" ? current.paidAt : null,
    })
    .where(eq(orders.id, orderId))
    .returning({
      id: orders.id,
      status: orders.status,
      paymentStatus: orders.paymentStatus,
      paymentReference: orders.paymentReference,
      paymentRejectReason: orders.paymentRejectReason,
      paidAt: orders.paidAt,
    });
  if (plan.issueFiscalDocument) await issueFiscalDocument(tx, orderId);

  const paymentStatusChanged = Boolean(plan.changes && payment.status);
  const notification = plan.changes && payment.status
    ? {
        title: "Pago actualizado",
        text: `El pago de tu pedido ${current.number} fue ${PAYMENT_LABEL[payment.status]}.${stockNote}`,
      }
    : null;
  return { updated, notification, paymentStatusChanged, lowStock, shortages };
}
