import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { orders } from "@/lib/db/schema/orders";
import { sendConfiguredAdminAlert } from "@/lib/site/alerts";
import { notifyOrderCustomer, type OrderActor } from "@/lib/admin/orders/common";
import { lockOrderForPatch } from "@/lib/admin/orders/current";
import { applyLogisticsCost } from "@/lib/admin/orders/logistics";
import { applyBalancePayment, revertBalancePayment } from "@/lib/admin/orders/balance";
import { applyPaymentChange } from "@/lib/admin/orders/payment";
import type { OrderPatchInput } from "@/lib/admin/orders/schemas";
import { applyShipmentChange } from "@/lib/admin/orders/shipment";
import { sendBalanceReceivedEmail, sendPaymentResultEmail, sendShipmentEmail } from "@/lib/orders/customer-mail";
import type { LowStockChange, StockShortage } from "@/lib/orders/inventory";
import { notifyLowStock, notifyStockShortages } from "@/lib/orders/stock-alerts";

interface PatchEffects {
  paymentStatusChanged: boolean;
  lowStock: LowStockChange[];
  shortages: StockShortage[];
}

/** Aplica notas internas, flete, adelanto, saldo o envío; devuelve `null` si el pedido no existe. */
export async function patchOrder(input: OrderPatchInput, actor: OrderActor) {
  const effects: PatchEffects = { paymentStatusChanged: false, lowStock: [], shortages: [] };
  const result = await db.transaction(async (tx) => {
    if ("internalNotes" in input) {
      const [order] = await tx
        .update(orders)
        .set({ internalNotes: input.internalNotes })
        .where(eq(orders.id, input.id))
        .returning({ id: orders.id, internalNotes: orders.internalNotes });
      return order ?? null;
    }
    if ("logisticsCostCents" in input) {
      return applyLogisticsCost(tx, input.id, input.logisticsCostCents, actor);
    }

    const current = await lockOrderForPatch(tx, input.id);
    if (!current) return null;

    let change;
    if ("payment" in input) {
      const paymentChange = await applyPaymentChange(tx, current, input.id, input.payment, actor);
      effects.paymentStatusChanged = paymentChange.paymentStatusChanged;
      effects.lowStock = paymentChange.lowStock;
      effects.shortages = paymentChange.shortages;
      change = paymentChange;
    } else if ("balance" in input) {
      change = await applyBalancePayment(tx, current, input.id, input.balance, actor);
    } else if ("balanceRevert" in input) {
      change = await revertBalancePayment(tx, current, input.id, input.balanceRevert, actor);
    } else {
      change = await applyShipmentChange(tx, current, input.id, input.shipment, input.notifyCustomer, actor);
    }

    if (current.userId && change.notification) {
      await notifyOrderCustomer(tx, current.userId, input.id, change.notification);
    }
    return change.updated ?? null;
  });
  return { result, effects };
}

/** Correos y alertas posteriores al commit de un PATCH de pedido. */
export async function dispatchPatchEffects(input: OrderPatchInput, effects: PatchEffects): Promise<void> {
  await notifyLowStock(effects.lowStock);
  const [mailed] = await db.select().from(orders).where(eq(orders.id, input.id)).limit(1);
  if (mailed) await notifyStockShortages(mailed.number, effects.shortages);

  if ("payment" in input) {
    const { payment } = input;
    if (mailed && effects.paymentStatusChanged && payment.status && payment.status !== "pendiente") {
      await sendPaymentResultEmail({
        number: mailed.number,
        buyerName: mailed.buyerName,
        buyerEmail: mailed.buyerEmail,
        totalCents: mailed.totalCents,
        paymentStatus: mailed.paymentStatus,
        isSourcingOrder: mailed.sourcingStatus !== null,
        depositCents: mailed.depositCents,
        accessPath: `/mi-cuenta/pedidos/${mailed.id}`,
      });
    }
    if (effects.paymentStatusChanged) {
      await sendConfiguredAdminAlert(
        "payments",
        `Pago actualizado del pedido ${input.id}`,
        [
          `Pedido: ${input.id}`,
          `Estado del pago: ${payment.status}`,
          payment.reference ? `Referencia: ${payment.reference}` : "",
          payment.rejectReason ? `Motivo de rechazo: ${payment.rejectReason}` : "",
        ].filter(Boolean).join("\n"),
      );
    }
  }

  if (mailed && "balance" in input) {
    await sendBalanceReceivedEmail({
      number: mailed.number,
      buyerName: mailed.buyerName,
      buyerEmail: mailed.buyerEmail,
      totalCents: mailed.totalCents,
      paymentStatus: mailed.paymentStatus,
      accessPath: `/mi-cuenta/pedidos/${mailed.id}`,
    });
    await sendConfiguredAdminAlert("payments", `Saldo cobrado del pedido ${mailed.number}`,
      `Pedido: ${mailed.number}\nSaldo: ${input.balance.method}${input.balance.reference ? ` · ${input.balance.reference}` : ""}\nYa puedes pagar el saldo a los productores.`);
  }

  if (mailed && "shipment" in input && (input.notifyCustomer || input.shipment.tracking)) {
    await sendShipmentEmail({
      number: mailed.number,
      buyerName: mailed.buyerName,
      buyerEmail: mailed.buyerEmail,
      totalCents: mailed.totalCents,
      paymentStatus: mailed.paymentStatus,
      shipmentCarrier: mailed.shipmentCarrier,
      shipmentTracking: mailed.shipmentTracking,
      accessPath: `/mi-cuenta/pedidos/${mailed.id}`,
    });
  }
}
