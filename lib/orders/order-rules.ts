/**
 * Reglas de negocio de los pedidos, sin dependencias de infraestructura.
 *
 * Hay dos modelos de pedido:
 * - Legado (`sourcingStatus === null`): consume inventario propio y emite
 *   numeración fiscal al confirmar el pago.
 * - Bajo pedido (`sourcingStatus !== null`): se confirma con el productor antes
 *   del adelanto (50 %), se registra el anticipo al productor antes de enviarlo
 *   y el saldo se cobra contra entrega. No usa inventario propio.
 */

export type OrderStatus = "pendiente" | "confirmado" | "preparando" | "en-camino" | "entregado" | "cancelado";
export type PaymentStatus = "pendiente" | "confirmado" | "rechazado" | "reembolso";
export type ShipmentStatus = "pendiente" | "preparando" | "en-ruta" | "entregado" | "incidencia";
export type PaymentMethod = "yape" | "transferencia" | "efectivo" | "tarjeta";

export class OrderOperationError extends Error {
  constructor(message: string, readonly statusCode: number) {
    super(message);
    this.name = "OrderOperationError";
  }
}

export const FULFILLMENT_STATUSES: readonly OrderStatus[] = ["confirmado", "preparando", "en-camino", "entregado"];

export interface OrderSnapshot {
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  sourcingStatus: "pendiente" | "confirmado" | null;
  cardAttemptStatus: "procesando" | "revision" | null;
  paymentMethod?: PaymentMethod;
  paymentReference?: string | null;
  /** Pago en dos partes: null en pedidos antiguos pagados al 100 %. */
  depositCents?: number | null;
  balanceStatus?: "pendiente" | "confirmado";
  shipmentCarrier?: string | null;
  shipmentTracking?: string | null;
}

const CLOSED_ORDER = "El pedido ya fue entregado y está cerrado.";

/**
 * Un pedido entregado está cerrado: solo admite notas internas, una incidencia
 * de postventa en el envío y el reembolso del pago con motivo.
 */
export function isClosedOrder(order: Pick<OrderSnapshot, "status">): boolean {
  return order.status === "entregado";
}

/** El flete deja de ser editable cuando el pedido se cierra. */
export function assertLogisticsEditable(order: Pick<OrderSnapshot, "status">): void {
  if (isClosedOrder(order)) {
    throw new OrderOperationError(`${CLOSED_ORDER} El costo de flete ya no se puede editar.`, 409);
  }
}

function changesText(next: string | undefined, current: string | null | undefined): boolean {
  return next !== undefined && (next.trim() || null) !== (current?.trim() || null);
}

/** Qué hacer con el inventario propio. */
export type InventoryAction = "commit" | "release" | "none";

export interface StatusChangePlan {
  inventory: InventoryAction;
  releaseReason: string;
  requireSupplierPurchases: boolean;
}

/** El pedido bajo pedido con pago en dos partes solo se entrega con el saldo cobrado. */
function assertBalanceSettledForDelivery(order: OrderSnapshot): void {
  const twoPart = isSourcingOrder(order) && order.depositCents != null;
  if (twoPart && order.balanceStatus !== "confirmado") {
    throw new OrderOperationError("Registra el saldo contra entrega antes de marcar el pedido como entregado.", 409);
  }
}

function isSourcingOrder(order: OrderSnapshot): boolean {
  return order.sourcingStatus !== null;
}

/** Convierte el estado general en su etapa equivalente de despacho. */
export function shipmentStatusForOrderStatus(status: OrderStatus): ShipmentStatus | null {
  switch (status) {
    case "pendiente":
    case "confirmado": return "pendiente";
    case "preparando": return "preparando";
    case "en-camino": return "en-ruta";
    case "entregado": return "entregado";
    case "cancelado": return null;
  }
}

/** Convierte una etapa de despacho al estado general, preservando incidencias y cancelaciones. */
export function orderStatusForShipmentStatus(order: OrderSnapshot, shipmentStatus: ShipmentStatus): OrderStatus {
  if (order.status === "cancelado" || shipmentStatus === "incidencia") return order.status;
  switch (shipmentStatus) {
    case "pendiente": return order.paymentStatus === "confirmado" ? "confirmado" : "pendiente";
    case "preparando": return "preparando";
    case "en-ruta": return "en-camino";
    case "entregado": return "entregado";
  }
}

/** Un pedido entregado es definitivo: no retrocede ni se cancela; los ajustes van por reembolso. */
function assertNotDelivered(order: OrderSnapshot, nextStatus: OrderStatus): void {
  if (order.status === "entregado" && nextStatus !== "entregado") {
    throw new OrderOperationError("Un pedido entregado no se puede retroceder ni cancelar. Si corresponde, registra un reembolso.", 409);
  }
}

function assertNoCardAttempt(order: OrderSnapshot): void {
  if (order.cardAttemptStatus) {
    throw new OrderOperationError("Hay un cobro con tarjeta pendiente de conciliación. No modifiques el pedido hasta revisarlo.", 409);
  }
}

/** Valida el cambio de estado del pedido y devuelve los efectos que debe aplicar la capa de datos. */
export function planStatusChange(current: OrderSnapshot, nextStatus: OrderStatus): StatusChangePlan {
  assertNoCardAttempt(current);
  assertNotDelivered(current, nextStatus);
  const sourcing = isSourcingOrder(current);
  const advancesFulfillment = FULFILLMENT_STATUSES.includes(nextStatus);

  if (sourcing && current.status === "cancelado" && nextStatus !== "cancelado") {
    throw new OrderOperationError("Una solicitud cancelada no se puede reabrir; crea una nueva solicitud.", 409);
  }
  if (sourcing && nextStatus === "cancelado" && current.paymentStatus === "confirmado") {
    throw new OrderOperationError("Gestiona el reembolso antes de cancelar un pedido pagado.", 409);
  }
  if (advancesFulfillment && current.paymentStatus !== "confirmado") {
    throw new OrderOperationError("Confirma el pago antes de avanzar el pedido.", 409);
  }
  if (nextStatus === "pendiente" && current.paymentStatus === "confirmado") {
    throw new OrderOperationError("Revierte el pago antes de marcar el pedido como pendiente.", 409);
  }
  if (nextStatus === "entregado") assertBalanceSettledForDelivery(current);

  let inventory: InventoryAction = "none";
  if (!sourcing && (nextStatus === "cancelado" || nextStatus === "pendiente")) inventory = "release";
  else if (!sourcing && advancesFulfillment) inventory = "commit";

  return {
    inventory,
    releaseReason: nextStatus === "cancelado" ? "Pedido cancelado" : "Pedido devuelto a pago pendiente",
    requireSupplierPurchases: sourcing && (nextStatus === "en-camino" || nextStatus === "entregado"),
  };
}

export interface PaymentUpdate {
  status?: PaymentStatus;
  reference?: string;
  rejectReason?: string;
  refundReason?: string;
}

export interface PaymentChangePlan {
  /** true si el estado del pago cambia realmente. */
  changes: boolean;
  nextStatus: OrderStatus;
  inventory: InventoryAction;
  releaseReason: string;
  issueFiscalDocument: boolean;
}

const PAYMENT_RELEASE_REASON: Record<Exclude<PaymentStatus, "confirmado">, string> = {
  pendiente: "Pago devuelto a pendiente",
  rechazado: "Pago rechazado",
  reembolso: "Pago reembolsado",
};

/** Estados en los que el pedido ya avanzó más allá de la confirmación del pago. */
const SHIPPED_OR_PREPARING: readonly OrderStatus[] = ["preparando", "en-camino", "entregado"];

/** La referencia de un pago confirmado es la evidencia del cobro: no se sobrescribe. */
function assertConfirmedReferenceUnchanged(current: OrderSnapshot, payment: PaymentUpdate): void {
  if (current.paymentStatus !== "confirmado" || payment.reference === undefined) return;
  if ((payment.status ?? "confirmado") !== "confirmado") return;
  if (payment.reference.trim() === (current.paymentReference ?? "").trim()) return;
  throw new OrderOperationError("La referencia de un pago confirmado no se puede modificar.", 409);
}

/** Valida la actualización del pago y calcula el nuevo estado del pedido y sus efectos. */
export function planPaymentChange(current: OrderSnapshot, payment: PaymentUpdate): PaymentChangePlan {
  assertNoCardAttempt(current);
  if (payment.status === "reembolso" && current.paymentStatus !== "confirmado") {
    throw new OrderOperationError("Solo se puede reembolsar un pago confirmado", 409);
  }
  if (payment.status === "reembolso" && payment.status !== current.paymentStatus && !payment.refundReason?.trim()) {
    throw new OrderOperationError("Indica el motivo del reembolso.", 409);
  }

  assertConfirmedReferenceUnchanged(current, payment);

  const sourcing = isSourcingOrder(current);
  const changes = Boolean(payment.status && payment.status !== current.paymentStatus);
  const plan: PaymentChangePlan = {
    changes,
    nextStatus: current.status,
    inventory: "none",
    releaseReason: "",
    issueFiscalDocument: false,
  };
  if (!changes || !payment.status) return plan;

  if (payment.status === "confirmado") {
    if (current.status === "cancelado") {
      throw new OrderOperationError("No se puede confirmar el pago de un pedido cancelado.", 409);
    }
    if (sourcing && current.sourcingStatus !== "confirmado") {
      throw new OrderOperationError("Confirma la disponibilidad antes de registrar el pago.", 409);
    }
    if (sourcing && current.paymentMethod === "tarjeta") {
      throw new OrderOperationError("Los pagos con tarjeta deben confirmarse mediante la pasarela.", 409);
    }
    if (sourcing && !(payment.reference ?? current.paymentReference)?.trim()) {
      throw new OrderOperationError("Registra la referencia de pago antes de confirmarlo.", 409);
    }
    plan.inventory = sourcing ? "none" : "commit";
    plan.issueFiscalDocument = !sourcing;
    if (current.status === "pendiente") plan.nextStatus = "confirmado";
    return plan;
  }

  if (payment.status !== "reembolso" && current.paymentStatus === "confirmado" && SHIPPED_OR_PREPARING.includes(current.status)) {
    throw new OrderOperationError(current.status === "entregado"
      ? "El pago de un pedido entregado no se puede revertir. Si corresponde, registra un reembolso."
      : "Regresa el pedido a «confirmado» antes de revertir el pago.", 409);
  }

  // Lo entregado no vuelve al inventario aunque se reembolse.
  plan.inventory = sourcing || current.status === "entregado" ? "none" : "release";
  plan.releaseReason = PAYMENT_RELEASE_REASON[payment.status];
  if ((payment.status === "rechazado" || payment.status === "reembolso")
    && (current.status === "pendiente" || current.status === "confirmado")) {
    plan.nextStatus = "cancelado";
  }
  if (payment.status === "pendiente" && current.paymentStatus === "confirmado" && current.status === "confirmado") {
    plan.nextStatus = "pendiente";
  }
  return plan;
}

export interface ShipmentUpdate {
  status: ShipmentStatus;
  carrier?: string;
  tracking?: string;
}

/** Valida la actualización del envío. Devuelve si hay que comprobar las compras al proveedor. */
export function planShipmentChange(current: OrderSnapshot, update: ShipmentUpdate): { requireSupplierPurchases: boolean } {
  assertNoCardAttempt(current);
  const shipmentStatus = update.status;
  if (isClosedOrder(current)) {
    if (shipmentStatus !== "entregado" && shipmentStatus !== "incidencia") {
      throw new OrderOperationError(`${CLOSED_ORDER} Solo puedes registrar una incidencia de postventa.`, 409);
    }
    if (changesText(update.carrier, current.shipmentCarrier) || changesText(update.tracking, current.shipmentTracking)) {
      throw new OrderOperationError(`${CLOSED_ORDER} El transportista y la guía ya no se pueden editar.`, 409);
    }
    return { requireSupplierPurchases: false };
  }
  const ships = shipmentStatus === "en-ruta" || shipmentStatus === "entregado";
  if (current.status === "cancelado" && shipmentStatus !== "pendiente" && shipmentStatus !== "incidencia") {
    throw new OrderOperationError("No se puede avanzar el envío de un pedido cancelado.", 409);
  }
  if (!isSourcingOrder(current) || !ships) return { requireSupplierPurchases: false };
  if (current.paymentStatus !== "confirmado" || current.status === "cancelado") {
    throw new OrderOperationError("Confirma el pago antes de registrar el envío.", 409);
  }
  if (shipmentStatus === "entregado") assertBalanceSettledForDelivery(current);
  return { requireSupplierPurchases: true };
}

/**
 * El cliente puede cancelar sin costo mientras el pedido siga pendiente y sin
 * pago: ni confirmado, ni con referencia registrada, ni con un cobro con
 * tarjeta en curso.
 */
export function planCustomerCancel(current: OrderSnapshot): void {
  if (current.status === "cancelado") {
    throw new OrderOperationError("El pedido ya está cancelado.", 409);
  }
  if (current.status !== "pendiente" || current.paymentStatus !== "pendiente") {
    throw new OrderOperationError("El pedido ya fue pagado o está en proceso. Contáctanos para cancelarlo.", 409);
  }
  if (current.cardAttemptStatus) {
    throw new OrderOperationError("Hay un cobro con tarjeta en revisión. Contáctanos para cancelar el pedido.", 409);
  }
  if (current.paymentReference?.trim()) {
    throw new OrderOperationError("Ya registraste un pago para este pedido. Contáctanos para cancelarlo.", 409);
  }
}
