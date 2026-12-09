import { balanceCents } from "@/lib/orders/payment-plan";
import type { AccountOrder } from "@/lib/store/account-store";

/** Saldos contra entrega pendientes de cobro (pedidos con adelanto confirmado). */
export function balanceReceivableSoles(orders: readonly AccountOrder[]): { amount: number; orders: number } {
  let cents = 0;
  let count = 0;
  for (const order of orders) {
    if (order.status === "cancelado" || order.paymentStatus !== "confirmado") continue;
    if (order.deposit == null || order.balanceStatus === "confirmado") continue;
    cents += balanceCents({
      totalCents: Math.round(order.total * 100),
      depositCents: Math.round(order.deposit * 100),
    });
    count += 1;
  }
  return { amount: cents / 100, orders: count };
}
