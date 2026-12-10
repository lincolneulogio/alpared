import { and, eq } from "drizzle-orm";
import { ulid } from "ulid";

import { db } from "@/lib/db";
import { auditLog } from "@/lib/db/schema/audit";
import { orderItems, orders } from "@/lib/db/schema/orders";
import { formatPEN } from "@/lib/currency";
import { assertCanPaySupplierBalance } from "@/lib/orders/balance-rules";
import { assertCanRegisterPurchase, SourcingRuleError } from "@/lib/orders/sourcing-rules";
import { supplierPaymentSplit } from "@/lib/orders/payment-plan";
import { isReceiptForPayment } from "@/lib/orders/supplier-receipts";

export type SupplierPaymentKind = "advance" | "balance";
export type SupplierPaymentMethod = "efectivo" | "yape" | "transferencia";
export type SupplierPaymentRequest = {
  itemId: string;
  kind: SupplierPaymentKind;
  action: "prepare" | "complete";
  method?: SupplierPaymentMethod;
  destination?: string;
  reference?: string;
  receiptKey?: string;
};

const METHOD_LABEL: Record<SupplierPaymentMethod, string> = {
  efectivo: "efectivo",
  yape: "Yape",
  transferencia: "transferencia bancaria",
};

/**
 * Registra un pago al productor de una línea: el anticipo tras el adelanto
 * del cliente, o el saldo tras cobrar el saldo contra entrega.
 * Devuelve false si el pedido o la línea no existen.
 */
export async function registerSupplierPayment(
  orderId: string,
  input: SupplierPaymentRequest,
  actor: { id: string; name: string },
): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update").limit(1);
    if (!order) return false;
    const [line] = await tx.select().from(orderItems)
      .where(and(eq(orderItems.orderId, orderId), eq(orderItems.id, input.itemId))).for("update").limit(1);
    if (!line) return false;

    const paymentLabel = input.kind === "balance" ? "saldo (50 %)" : order.depositCents === null ? "pago único" : "anticipo (50 %)";

    const paidAt = input.kind === "advance" ? line.supplierPurchasedAt : line.supplierBalancePaidAt;
    const preparedAt = input.kind === "advance" ? line.supplierAdvancePreparedAt : line.supplierBalancePreparedAt;
    const method = input.kind === "advance" ? line.supplierAdvanceMethod : line.supplierBalanceMethod;
    if (paidAt) throw new SourcingRuleError(`El ${paymentLabel} ya está registrado como pagado.`, 409);

    if (input.kind === "advance") {
      assertCanRegisterPurchase(order, line);
    } else {
      assertCanPaySupplierBalance(order, line);
    }

    if (input.action === "prepare") {
      if (!input.method) throw new SourcingRuleError("Selecciona el medio para pagar al proveedor.");
      if (input.method !== "efectivo" && !input.destination?.trim()) {
        throw new SourcingRuleError("Ingresa la cuenta o número de destino del proveedor.");
      }
      const destination = input.method === "efectivo" ? "Entrega en efectivo" : input.destination?.trim() ?? "";
      const prepared = input.kind === "advance"
        ? { supplierAdvancePreparedAt: new Date(), supplierAdvanceMethod: input.method, supplierAdvanceDestination: destination }
        : { supplierBalancePreparedAt: new Date(), supplierBalanceMethod: input.method, supplierBalanceDestination: destination };
      await tx.update(orderItems).set(prepared).where(eq(orderItems.id, line.id));
      await tx.insert(auditLog).values({
        id: ulid(), actorId: actor.id, actorName: actor.name,
        action: `Preparó el ${paymentLabel} al proveedor ${line.supplierName ?? ""} por ${line.productName} del pedido ${order.number} mediante ${METHOD_LABEL[input.method]}`,
        module: "Pedidos",
      });
      return true;
    }

    if (!preparedAt || !method) {
      throw new SourcingRuleError("Prepara primero el pago al proveedor antes de confirmarlo.", 409);
    }
    if (method !== "efectivo" && !input.reference?.trim()) {
      throw new SourcingRuleError("Ingresa el número de operación del pago.");
    }
    if (input.receiptKey && !isReceiptForPayment(input.receiptKey, orderId, line.id, input.kind)) {
      throw new SourcingRuleError("El comprobante no corresponde a este pago. Súbelo de nuevo desde esta línea.", 409);
    }
    if (line.supplierUnitCostCents === null) {
      throw new SourcingRuleError("Registra el costo del proveedor antes de confirmar el pago.", 409);
    }

    const split = supplierPaymentSplit(line.supplierUnitCostCents, line.quantity);
    const amountCents = input.kind === "advance" ? split.firstCents : split.secondCents;
    const completed = input.kind === "advance"
      ? {
        supplierPurchasedAt: new Date(),
        supplierAdvanceReference: input.reference?.trim() || null,
        supplierAdvanceReceiptKey: input.receiptKey ?? null,
      }
      : {
        supplierBalancePaidAt: new Date(),
        supplierBalanceReference: input.reference?.trim() || null,
        supplierBalanceReceiptKey: input.receiptKey ?? null,
      };
    await tx.update(orderItems).set(completed).where(eq(orderItems.id, line.id));
    await tx.insert(auditLog).values({
      id: ulid(), actorId: actor.id, actorName: actor.name,
      action: `Confirmó el pago del ${paymentLabel} por ${formatPEN(amountCents / 100)} al proveedor ${line.supplierName ?? ""} por ${line.productName} del pedido ${order.number} mediante ${METHOD_LABEL[method]}${input.reference?.trim() ? `, operación ${input.reference.trim()}` : ""}`,
      module: "Pedidos",
    });
    return true;
  });
}
