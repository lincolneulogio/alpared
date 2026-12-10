import { eq } from "drizzle-orm";

import { orderItems, orders } from "@/lib/db/schema/orders";
import { formatPEN } from "@/lib/currency";
import { supplierPaidCents } from "@/lib/orders/payment-plan";
import { recordOrderAudit, type OrderActor } from "@/lib/admin/orders/common";
import type { LockedOrder } from "@/lib/admin/orders/current";
import type { PaymentInput } from "@/lib/admin/orders/schemas";
import { issueFiscalDocument } from "@/lib/orders/fiscal";
import {
  commitOrderInventory,
  releaseOrderInventory,
  type LowStockChange,
  type StockShortage,
} from "@/lib/orders/inventory";
import { OrderOperationError, planPaymentChange } from "@/lib/orders/order-rules";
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
  actor: OrderActor,
) {
  const plan = planPaymentChange(current, payment);
  const supplierPaid = plan.changes && payment.status === "reembolso"
    ? await assertRefundAcknowledgesSupplierPayments(tx, current, orderId, payment)
    : 0;
  let lowStock: LowStockChange[] = [];
  let shortages: StockShortage[] = [];
  let stockNote = "";

  if (plan.inventory === "commit") {
    const committed = await commitOrderInventory(tx, orderId, actor.name, await minStockOf(tx));
    lowStock = committed.lowStock;
    shortages = committed.shortages;
    stockNote = " El stock de los artículos ya fue descontado.";
  } else if (plan.inventory === "release") {
    const released = await releaseOrderInventory(tx, orderId, actor.name, plan.releaseReason);
    if (released) stockNote = " Las unidades volvieron al inventario.";
  }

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
          : payment.status === "reembolso" && plan.changes
            ? payment.refundReason?.trim() || null
            : payment.status === "reembolso" ? current.paymentRejectReason : null,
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
  await auditPaymentChange(tx, actor, current, payment, plan.changes);
  if (supplierPaid > 0) {
    await recordOrderAudit(tx, actor,
      `Reembolsó el pedido ${current.number} con ${formatPEN(supplierPaid / 100)} ya pagados a productores, asumidos por AlpaRed`);
  }

  const paymentStatusChanged = Boolean(plan.changes && payment.status);
  const notification = plan.changes && payment.status
    ? {
        title: "Pago actualizado",
        text: `El ${current.depositCents === null ? "pago" : "adelanto"} de tu pedido ${current.number} fue ${PAYMENT_LABEL[payment.status]}.${stockNote}`,
      }
    : null;
  return { updated, notification, paymentStatusChanged, lowStock, shortages };
}

/**
 * Un reembolso con pagos a productores ya hechos solo se acepta si el equipo
 * lo confirma de forma explícita. Devuelve el importe pagado a productores.
 */
async function assertRefundAcknowledgesSupplierPayments(
  tx: DbTransaction,
  current: LockedOrder,
  orderId: string,
  payment: PaymentInput,
): Promise<number> {
  if (current.sourcingStatus === null) return 0;
  const lines = await tx.select({
    supplierUnitCostCents: orderItems.supplierUnitCostCents,
    quantity: orderItems.quantity,
    supplierPurchasedAt: orderItems.supplierPurchasedAt,
    supplierBalancePaidAt: orderItems.supplierBalancePaidAt,
  }).from(orderItems).where(eq(orderItems.orderId, orderId)).for("update");
  const paid = supplierPaidCents(lines, current.depositCents !== null);
  if (paid > 0 && !payment.acknowledgeSupplierPayments) {
    throw new OrderOperationError(
      `Ya pagaste ${formatPEN(paid / 100)} a productores por este pedido. Confirma que AlpaRed asume ese importe para registrar el reembolso.`,
      409,
    );
  }
  return paid;
}

/** Registra quién cambió el estado o la referencia del pago, con el valor anterior. */
async function auditPaymentChange(
  tx: DbTransaction,
  actor: OrderActor,
  current: LockedOrder,
  payment: PaymentInput,
  statusChanged: boolean,
) {
  const details: string[] = [];
  if (statusChanged && payment.status) {
    details.push(`estado de «${PAYMENT_LABEL[current.paymentStatus]}» a «${PAYMENT_LABEL[payment.status]}»`);
  }
  const previousReference = current.paymentReference ?? "";
  if (payment.reference !== undefined && payment.reference !== previousReference) {
    details.push(`referencia de «${previousReference || "sin referencia"}» a «${payment.reference || "sin referencia"}»`);
  }
  if (payment.status === "rechazado" && payment.rejectReason) details.push(`motivo: ${payment.rejectReason}`);
  if (statusChanged && payment.status === "reembolso" && payment.refundReason) details.push(`motivo: ${payment.refundReason}`);
  if (details.length === 0) return;
  await recordOrderAudit(tx, actor, `Actualizó el pago del pedido ${current.number}: ${details.join("; ")}`);
}
