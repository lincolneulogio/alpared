import { eq } from "drizzle-orm";

import { orders } from "@/lib/db/schema/orders";
import type { LockedOrder } from "@/lib/admin/orders/current";
import type { BalanceInput } from "@/lib/admin/orders/schemas";
import { assertCanRegisterBalance } from "@/lib/orders/balance-rules";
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
  return {
    updated,
    notification: {
      title: "Saldo recibido",
      text: `Registramos el pago del saldo (${amount}) de tu pedido ${current.number}. ¡Gracias por tu compra!`,
    },
  };
}
