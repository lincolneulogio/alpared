import "server-only";

import { env } from "@/lib/env";
import { formatPEN } from "@/lib/currency";
import { sendEmail, createAuthEmailHtml } from "@/lib/email";
import { logger } from "@/lib/logger";
import { DEPOSIT_EXPIRY_HOURS } from "@/lib/jobs/deposit-deadline";

interface OrderMail {
  number: string;
  buyerName: string;
  buyerEmail: string;
  totalCents: number;
  paymentStatus: string;
  shipmentCarrier?: string | null;
  shipmentTracking?: string | null;
  accessPath?: string;
  /** Adelanto del 50 %; null o ausente en pedidos antiguos pagados al 100 %. */
  depositCents?: number | null;
}

function depositText(order: OrderMail): string {
  if (order.depositCents == null) return "";
  const balance = order.totalCents - order.depositCents;
  return ` Adelanto (50 %): ${formatPEN(order.depositCents / 100)}. Saldo contra entrega: ${formatPEN(balance / 100)}.`;
}

async function deliver(
  order: OrderMail,
  subject: string,
  heading: string,
  message: string,
) {
  const url = new URL(
    order.accessPath ?? "/mi-cuenta/pedidos",
    env.NEXT_PUBLIC_APP_URL,
  ).toString();
  try {
    await sendEmail({
      to: order.buyerEmail,
      subject,
      text: `${message}\n\nTotal: ${formatPEN(order.totalCents / 100)}\n${url}`,
      html: await createAuthEmailHtml({
        name: order.buyerName,
        preheader: heading,
        heading,
        message,
        actionLabel: "Ver pedido",
        url,
        footer:
          "AlpaRed · Este correo confirma una operación de tu compra.",
      }),
    });
  } catch (cause) {
    logger.error("No se pudo enviar el correo del pedido", {
      order: order.number,
      cause: cause instanceof Error ? cause.message : "error",
    });
  }
}

export async function sendOrderReceivedEmail(order: OrderMail) {
  await deliver(
    order,
    `Recibimos tu pedido ${order.number}`,
    "Pedido registrado",
    `Recibimos ${order.number}. Confirmaremos la disponibilidad con el productor antes de habilitar el adelanto. El total solicitado es ${formatPEN(order.totalCents / 100)}.${depositText(order)}`,
  );
}

export async function sendAvailabilityConfirmedEmail(order: OrderMail) {
  await deliver(order, `Disponibilidad confirmada ${order.number}`, "Tu pedido está listo para el adelanto",
    `Confirmamos la disponibilidad de ${order.number}. Paga el adelanto desde tu cuenta para que compremos los animales al productor. Mantenemos la reserva ${DEPOSIT_EXPIRY_HOURS} horas; después la solicitud se cancela automáticamente.${depositText(order)}`);
}

export async function sendPaymentResultEmail(order: OrderMail) {
  const accepted = order.paymentStatus === "confirmado";
  await deliver(
    order,
    accepted
      ? `Pago confirmado ${order.number}`
      : `Pago no confirmado ${order.number}`,
    accepted ? "Pago confirmado" : "Pago no confirmado",
    accepted
      ? order.depositCents == null
        ? `Confirmamos el pago de ${order.number}. Puedes consultar su estado desde tu cuenta.`
        : `Confirmamos el adelanto de ${order.number}. Coordinamos la compra al productor, la documentación sanitaria y el transporte.${depositText(order)}`
      : `No pudimos confirmar el pago de ${order.number}. Si ya pagaste, responde este correo con tu constancia.`,
  );
}

export async function sendShipmentEmail(order: OrderMail) {
  const tracking = order.shipmentTracking
    ? ` Guía: ${order.shipmentTracking}.`
    : "";
  const carrier = order.shipmentCarrier
    ? ` Transportista: ${order.shipmentCarrier}.`
    : "";
  await deliver(
    order,
    `Envío de tu pedido ${order.number}`,
    "Tu pedido va en camino",
    `Actualizamos el envío de ${order.number}.${carrier}${tracking}`,
  );
}

export async function sendBalanceReceivedEmail(order: OrderMail) {
  await deliver(
    order,
    `Pedido ${order.number} completado`,
    "Recibimos el saldo de tu pedido",
    `Registramos el pago del saldo contra entrega de ${order.number}. ¡Gracias por comprar en AlpaRed!`,
  );
}

function deadlineLabel(deadline: Date): string {
  return deadline.toLocaleString("es-PE", { timeZone: "America/Lima", dateStyle: "long", timeStyle: "short" });
}

/** Recordatorio de que el adelanto sigue pendiente y hasta cuándo se mantiene la reserva. */
export async function sendDepositReminderEmail(order: OrderMail, deadline: Date, finalNotice: boolean) {
  await deliver(
    order,
    finalNotice ? `Último aviso: adelanto pendiente de ${order.number}` : `Tu adelanto de ${order.number} está pendiente`,
    finalNotice ? "Tu reserva vence pronto" : "Recuerda pagar el adelanto",
    `Los productores tienen reservados los animales de ${order.number}. Paga el adelanto antes del ${deadlineLabel(deadline)} (hora de Lima) para mantener la reserva; después la solicitud se cancelará automáticamente.${depositText(order)} Si ya pagaste, informa el número de operación desde tu cuenta.`,
  );
}

/** La solicitud venció sin adelanto y se canceló. */
export async function sendOrderExpiredEmail(order: OrderMail) {
  await deliver(
    order,
    `Solicitud ${order.number} cancelada por falta de adelanto`,
    "Tu solicitud venció",
    `Cancelamos ${order.number} porque no recibimos el adelanto dentro del plazo de reserva. No se realizó ningún cobro. Si aún te interesa, puedes hacer un nuevo pedido o escribirnos para coordinar.`,
  );
}
