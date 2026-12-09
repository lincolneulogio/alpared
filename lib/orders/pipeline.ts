/**
 * Etapa operativa de un pedido según el flujograma del plan de negocios
 * (cap. III): confirmación → adelanto → compra al productor → preparación y
 * documentación → transporte y entrega → pago final y cierre. Pura.
 */

export type PipelineStage =
  | "por-confirmar"
  | "adelanto-pendiente"
  | "adelanto-por-verificar"
  | "anticipo-productor"
  | "preparacion"
  | "en-transporte"
  | "saldo-productor"
  | "cerrado"
  | "cancelado";

export interface PipelineOrder {
  status: string;
  paymentStatus: string;
  sourcingStatus?: "pendiente" | "confirmado" | null;
  paymentReference: string | null;
  cardAttemptStatus?: string | null;
  deposit?: number | null;
  balanceStatus?: "pendiente" | "confirmado";
  lines: readonly { supplierPurchasedAt?: string | null; supplierBalancePaidAt?: string | null }[];
}

export const PIPELINE_STAGES: readonly { id: PipelineStage; label: string; action: string }[] = [
  { id: "por-confirmar", label: "Por confirmar disponibilidad", action: "Confirma con el productor y registra el costo" },
  { id: "adelanto-pendiente", label: "Esperando adelanto", action: "El cliente debe pagar el 50 %" },
  { id: "adelanto-por-verificar", label: "Adelanto por verificar", action: "Verifica la referencia del adelanto" },
  { id: "anticipo-productor", label: "Anticipo al productor", action: "Paga el 50 % al productor" },
  { id: "preparacion", label: "Preparación y documentación", action: "Coordina SENASA, guías y transporte" },
  { id: "en-transporte", label: "Transporte y entrega", action: "Cobra el saldo contra entrega y confirma la entrega" },
  { id: "saldo-productor", label: "Saldo al productor", action: "Paga el saldo al productor" },
  { id: "cerrado", label: "Operación cerrada", action: "" },
  { id: "cancelado", label: "Cancelado", action: "" },
];

export function pipelineStage(order: PipelineOrder): PipelineStage {
  if (order.status === "cancelado") return "cancelado";
  if (order.sourcingStatus === "pendiente") return "por-confirmar";
  if (order.paymentStatus !== "confirmado") {
    return order.paymentReference || order.cardAttemptStatus ? "adelanto-por-verificar" : "adelanto-pendiente";
  }
  if (order.sourcingStatus == null) return order.status === "entregado" ? "cerrado" : "preparacion";
  if (order.lines.some((line) => !line.supplierPurchasedAt)) return "anticipo-productor";
  const twoPart = order.deposit != null;
  if (twoPart && order.balanceStatus !== "confirmado") {
    return order.status === "en-camino" || order.status === "entregado" ? "en-transporte" : "preparacion";
  }
  if (twoPart && order.lines.some((line) => !line.supplierBalancePaidAt)) return "saldo-productor";
  return order.status === "entregado" ? "cerrado" : "en-transporte";
}

/** Cuántos pedidos hay en cada etapa. */
export function countByStage(orders: readonly PipelineOrder[]): Record<PipelineStage, number> {
  const counts = Object.fromEntries(PIPELINE_STAGES.map(({ id }) => [id, 0])) as Record<PipelineStage, number>;
  for (const order of orders) counts[pipelineStage(order)] += 1;
  return counts;
}
