/**
 * Plazo para pagar el adelanto una vez confirmada la disponibilidad: dos recordatorios
 * y, si no hay pago, la solicitud vence y se cancela para liberar al productor.
 * Funciones puras.
 */

export const DEPOSIT_REMINDER_HOURS = [24, 48] as const;
export const DEPOSIT_EXPIRY_HOURS = 72;

const HOUR_MS = 60 * 60 * 1000;

export interface DepositDeadlineOrder {
  status: string;
  paymentStatus: string;
  sourcingStatus: string;
  paymentMethod: string;
  paymentReference: string | null;
  cardAttemptStatus: string | null;
  sourcingConfirmedAt: Date | null;
  depositRemindersSent: number;
}

export type DepositDeadlineAction =
  | { kind: "remind"; reminder: number; hoursLeft: number }
  | { kind: "expire" }
  | { kind: "none" };

/** Solo corre el plazo si el adelanto está pendiente y el cliente aún no informó ni inició un pago. */
export function isAwaitingDeposit(order: DepositDeadlineOrder): boolean {
  return order.status === "pendiente"
    && order.paymentStatus === "pendiente"
    && order.sourcingStatus === "confirmado"
    // El efectivo se coordina con el equipo: no vence solo.
    && order.paymentMethod !== "efectivo"
    && !order.paymentReference
    && !order.cardAttemptStatus
    && order.sourcingConfirmedAt !== null;
}

export function depositDeadlineAction(order: DepositDeadlineOrder, now: Date): DepositDeadlineAction {
  if (!isAwaitingDeposit(order) || !order.sourcingConfirmedAt) return { kind: "none" };
  const elapsedHours = (now.getTime() - order.sourcingConfirmedAt.getTime()) / HOUR_MS;
  if (elapsedHours >= DEPOSIT_EXPIRY_HOURS) return { kind: "expire" };

  // Solo el recordatorio más reciente que corresponda: tras una caída no se envían dos seguidos.
  const due = DEPOSIT_REMINDER_HOURS.filter((hours) => elapsedHours >= hours).length;
  if (due > order.depositRemindersSent) {
    return { kind: "remind", reminder: due, hoursLeft: Math.max(1, Math.ceil(DEPOSIT_EXPIRY_HOURS - elapsedHours)) };
  }
  return { kind: "none" };
}

/** Fecha límite para pagar el adelanto. */
export function depositDeadline(sourcingConfirmedAt: Date): Date {
  return new Date(sourcingConfirmedAt.getTime() + DEPOSIT_EXPIRY_HOURS * HOUR_MS);
}
