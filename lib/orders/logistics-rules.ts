import { OrderOperationError } from "@/lib/orders/order-rules";

/** Mes contable "YYYY-MM" de una fecha en hora de Lima (UTC-5, sin horario de verano). */
export function limaMonthOf(date: Date): string {
  return new Date(date.getTime() - 5 * 60 * 60 * 1000).toISOString().slice(0, 7);
}

/**
 * El flete entra en la ganancia del mes en que se confirmó el pago. Una vez
 * cerrado ese mes ya no se corrige, para no alterar resultados ya reportados.
 */
export function assertLogisticsCostEditable(paidAt: Date | null, now: Date = new Date()): void {
  if (paidAt && limaMonthOf(paidAt) < limaMonthOf(now)) {
    throw new OrderOperationError("El flete de un pedido de un mes ya cerrado no se puede modificar.", 409);
  }
}
