import { OrderOperationError } from "@/lib/orders/order-rules";

/**
 * Segunda parte de la operación: el cliente cancela el saldo contra entrega y
 * después AlpaRed paga el saldo al productor. Reglas puras.
 */

export type BalanceStatus = "pendiente" | "confirmado";

export interface BalanceOrderState {
  status: string;
  paymentStatus: string;
  shipmentStatus: string;
  sourcingStatus: "pendiente" | "confirmado" | null;
  /** null en pedidos antiguos pagados al 100 %. */
  depositCents: number | null;
  balanceStatus: BalanceStatus;
}

export function usesTwoPartPayment(order: Pick<BalanceOrderState, "sourcingStatus" | "depositCents">): boolean {
  return order.sourcingStatus !== null && order.depositCents !== null;
}

/** true si el pedido ya no debe saldo al cliente (o no usa pago en dos partes). */
export function isBalanceSettled(order: Pick<BalanceOrderState, "sourcingStatus" | "depositCents" | "balanceStatus">): boolean {
  return !usesTwoPartPayment(order) || order.balanceStatus === "confirmado";
}

/** El saldo se cobra contra entrega: con el pedido en ruta o entregado. */
export function assertCanRegisterBalance(order: BalanceOrderState): void {
  if (!usesTwoPartPayment(order)) {
    throw new OrderOperationError("Este pedido no tiene saldo contra entrega.", 409);
  }
  if (order.status === "cancelado") throw new OrderOperationError("El pedido está cancelado.", 409);
  if (order.paymentStatus !== "confirmado") {
    throw new OrderOperationError("Confirma primero el adelanto del cliente.", 409);
  }
  if (order.balanceStatus === "confirmado") throw new OrderOperationError("El saldo ya está registrado.", 409);
  const inDelivery = order.status === "en-camino" || order.status === "entregado"
    || order.shipmentStatus === "en-ruta" || order.shipmentStatus === "entregado";
  if (!inDelivery) {
    throw new OrderOperationError("El saldo se cobra contra entrega: marca el envío en ruta antes de registrarlo.", 409);
  }
}

/** No se entrega un pedido sin haber cobrado el saldo. */
export function assertDeliveryAllowed(order: BalanceOrderState): void {
  if (!isBalanceSettled(order)) {
    throw new OrderOperationError("Registra el saldo contra entrega antes de marcar el pedido como entregado.", 409);
  }
}

export interface SupplierLineState {
  supplierId: string | null;
  supplierPurchasedAt: Date | null;
  supplierBalancePaidAt: Date | null;
}

/** El saldo al productor se paga una vez, después del anticipo y del cobro del saldo al cliente. */
export function assertCanPaySupplierBalance(order: BalanceOrderState, line: SupplierLineState): void {
  if (order.sourcingStatus !== "confirmado" || order.status === "cancelado") {
    throw new OrderOperationError("El pedido no admite pagos al proveedor.", 409);
  }
  if (!line.supplierId) throw new OrderOperationError("La línea no tiene un proveedor asignado.", 409);
  if (!line.supplierPurchasedAt) throw new OrderOperationError("Registra primero el anticipo al proveedor.", 409);
  if (line.supplierBalancePaidAt) throw new OrderOperationError("El saldo de esta línea ya está pagado.", 409);
  if (!isBalanceSettled(order)) {
    throw new OrderOperationError("Paga el saldo al proveedor después de cobrar el saldo al cliente.", 409);
  }
}

/**
 * Corrige un saldo registrado por error. Solo mientras el pedido no esté
 * entregado y no se haya pagado el saldo a ningún productor con ese dinero.
 */
export function assertCanRevertBalance(
  order: BalanceOrderState,
  lines: Pick<SupplierLineState, "supplierBalancePaidAt">[],
): void {
  if (!usesTwoPartPayment(order)) {
    throw new OrderOperationError("Este pedido no tiene saldo contra entrega.", 409);
  }
  if (order.balanceStatus !== "confirmado") throw new OrderOperationError("El saldo no está registrado.", 409);
  if (order.status === "entregado" || order.shipmentStatus === "entregado") {
    throw new OrderOperationError("El pedido ya está entregado: el saldo cobrado no se puede revertir.", 409);
  }
  if (lines.some((line) => line.supplierBalancePaidAt)) {
    throw new OrderOperationError("Ya pagaste el saldo a un productor con este cobro. No se puede revertir el saldo.", 409);
  }
}
