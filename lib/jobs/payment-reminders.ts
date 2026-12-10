import "server-only";

import { and, eq, isNotNull, isNull, ne } from "drizzle-orm";
import { ulid } from "ulid";

import { db } from "@/lib/db";
import { userNotifications } from "@/lib/db/schema/account";
import { auditLog } from "@/lib/db/schema/audit";
import { orders } from "@/lib/db/schema/orders";
import { sendDepositReminderEmail, sendOrderExpiredEmail } from "@/lib/orders/customer-mail";
import { sendConfiguredAdminAlert } from "@/lib/site/alerts";
import { DEPOSIT_REMINDER_HOURS, depositDeadline, depositDeadlineAction } from "./deposit-deadline";

export interface PaymentRemindersResult {
  reviewed: number;
  reminded: number;
  expired: number;
}

const SYSTEM_ACTOR = "Sistema (tarea programada)";

type Candidate = typeof orders.$inferSelect;

function mailOf(order: Candidate) {
  return {
    number: order.number,
    buyerName: order.buyerName,
    buyerEmail: order.buyerEmail,
    totalCents: order.totalCents,
    paymentStatus: order.paymentStatus,
    depositCents: order.depositCents,
    accessPath: `/mi-cuenta/pedidos/${order.id}`,
  };
}

/** Marca el recordatorio solo si nadie lo envió antes (idempotente frente a ejecuciones repetidas). */
async function remind(order: Candidate, reminder: number): Promise<boolean> {
  const claimed = await db.transaction(async (tx) => {
    const [updated] = await tx.update(orders)
      .set({ depositRemindersSent: reminder })
      .where(and(eq(orders.id, order.id), eq(orders.depositRemindersSent, order.depositRemindersSent), eq(orders.paymentStatus, "pendiente")))
      .returning({ id: orders.id });
    if (!updated) return false;
    if (order.userId) {
      await tx.insert(userNotifications).values({
        id: ulid(), userId: order.userId, orderId: order.id, type: "pedidos", href: `/mi-cuenta/pedidos/${order.id}`,
        title: reminder >= DEPOSIT_REMINDER_HOURS.length ? "Último aviso: adelanto pendiente" : "Adelanto pendiente",
        text: `Paga el adelanto de ${order.number} para mantener la reserva con el productor.`,
      });
    }
    return true;
  });
  if (claimed && order.sourcingConfirmedAt) {
    await sendDepositReminderEmail(mailOf(order), depositDeadline(order.sourcingConfirmedAt), reminder >= DEPOSIT_REMINDER_HOURS.length);
  }
  return claimed;
}

/** Cancela la solicitud vencida volviendo a comprobar, con el pedido bloqueado, que sigue sin pago. */
async function expire(order: Candidate, now: Date): Promise<boolean> {
  const cancelled = await db.transaction(async (tx) => {
    const [current] = await tx.select().from(orders).where(eq(orders.id, order.id)).for("update").limit(1);
    if (!current || depositDeadlineAction(current, now).kind !== "expire") return false;
    await tx.update(orders).set({ status: "cancelado" }).where(eq(orders.id, order.id));
    await tx.insert(auditLog).values({
      id: ulid(), actorId: null, actorName: SYSTEM_ACTOR, module: "Pedidos",
      action: `Canceló el pedido ${order.number}: el adelanto no se pagó dentro del plazo`,
    });
    if (order.userId) {
      await tx.insert(userNotifications).values({
        id: ulid(), userId: order.userId, orderId: order.id, type: "pedidos", href: `/mi-cuenta/pedidos/${order.id}`,
        title: "Solicitud cancelada", text: `${order.number} venció sin adelanto y se canceló. No se realizó ningún cobro.`,
      });
    }
    return true;
  });
  if (cancelled) {
    await sendOrderExpiredEmail(mailOf(order));
    await sendConfiguredAdminAlert("orders", `Pedido ${order.number} vencido`,
      `El pedido ${order.number} se canceló automáticamente porque el cliente no pagó el adelanto en el plazo. Avisa al productor para liberar la reserva.`);
  }
  return cancelled;
}

/** Recorre las solicitudes con adelanto pendiente: recuerda el pago o las cancela al vencer. */
export async function runPaymentReminders(now = new Date()): Promise<PaymentRemindersResult> {
  const candidates = await db.select().from(orders).where(and(
    eq(orders.status, "pendiente"),
    eq(orders.paymentStatus, "pendiente"),
    eq(orders.sourcingStatus, "confirmado"),
    ne(orders.paymentMethod, "efectivo"),
    isNull(orders.paymentReference),
    isNull(orders.cardAttemptStatus),
    isNotNull(orders.sourcingConfirmedAt),
  ));

  const result: PaymentRemindersResult = { reviewed: candidates.length, reminded: 0, expired: 0 };
  for (const order of candidates) {
    const action = depositDeadlineAction(order, now);
    if (action.kind === "remind" && await remind(order, action.reminder)) result.reminded += 1;
    if (action.kind === "expire" && await expire(order, now)) result.expired += 1;
  }
  return result;
}
