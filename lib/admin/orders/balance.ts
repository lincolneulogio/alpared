import { eq } from "drizzle-orm";

import { orderItems, orders } from "@/lib/db/schema/orders";
import { recordOrderAudit, type OrderActor } from "@/lib/admin/orders/common";
import type { LockedOrder } from "@/lib/admin/orders/current";
import type { BalanceInput, BalanceRevertInput } from "@/lib/admin/orders/schemas";
import { assertCanRegisterBalance, assertCanRevertBalance } from "@/lib/orders/balance-rules";
import { formatPEN } from "@/lib/currency";
import { balanceCents } from "@/lib/orders/payment-plan";
import type { DbTransaction } from "@/lib/orders/db-transaction";

const METHOD_LABEL: Record<BalanceInput["method"], string> = {
  efectivo: "Efectivo",
  yape: "Yape",
  transferencia: "Transferencia",
  tarjeta: "Tarjeta (POS)",
};

/** Registra el cobro del saldo contra entrega dentro de la transacción del pedido. */
export async function applyBalancePayment(
  tx: DbTransaction,
  current: LockedOrder,
  orderId: string,
  balance: BalanceInput,
  actor: OrderActor,
) {
  assertCanRegisterBalance(current);
  const [updated] = await tx
    .update(orders)
    .set({
      balanceStatus: "confirmado",
      balanceReference: balance.reference
        ? `${METHOD_LABEL[balance.method]} · ${balance.reference}`
        : METHOD_LABEL[balance.method],
      balancePaidAt: new Date(),
    })
    .where(eq(orders.id, orderId))
    .returning({
      id: orders.id,
      balanceStatus: orders.balanceStatus,
      balanceReference: orders.balanceReference,
      balancePaidAt: orders.balancePaidAt,
    });
  const amount = formatPEN(balanceCents(current) / 100);
  await recordOrderAudit(tx, actor,
    `Registró el saldo contra entrega (${amount}) del pedido ${current.number}: ${updated?.balanceReference ?? METHOD_LABEL[balance.method]}`);
  return {
    updated,
    notification: {
      title: "Saldo recibido",
      text: `Registramos el pago del saldo (${amount}) de tu pedido ${current.number}. ¡Gracias por tu compra!`,
    },
  };
}

/** Revierte un saldo registrado por error; deja el motivo y la referencia anterior en la auditoría. */
export async function revertBalancePayment(
  tx: DbTransaction,
  current: LockedOrder,
  orderId: string,
  revert: BalanceRevertInput,
  actor: OrderActor,
) {
  const lines = await tx.select({ supplierBalancePaidAt: orderItems.supplierBalancePaidAt })
    .from(orderItems).where(eq(orderItems.orderId, orderId)).for("update");
  assertCanRevertBalance(current, lines);
  const [updated] = await tx
    .update(orders)
    .set({ balanceStatus: "pendiente", balanceReference: null, balancePaidAt: null })
    .where(eq(orders.id, orderId))
    .returning({
      id: orders.id,
      balanceStatus: orders.balanceStatus,
      balanceReference: orders.balanceReference,
      balancePaidAt: orders.balancePaidAt,
    });
  await recordOrderAudit(tx, actor,
    `Revirtió el saldo contra entrega del pedido ${current.number} (antes: ${current.balanceReference ?? "sin referencia"}). Motivo: ${revert.reason}`);
  return { updated, notification: null };
}
