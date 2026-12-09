import "server-only";

import { env } from "@/lib/env";
import { formatPEN } from "@/lib/currency";
import { sendEmail, createAuthEmailHtml } from "@/lib/email";
import { logger } from "@/lib/logger";

interface OrderMail {
  number: string;
  buyerName: string;
  buyerEmail: string;
  totalCents: number;
  paymentStatus: string;
  shipmentCarrier?: string | null;
  shipmentTracking?: string | null;
  accessPath?: string;
  isSourcingOrder?: boolean;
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
    `Confirmamos la disponibilidad de ${order.number}. Paga el adelanto desde tu cuenta para que compremos los animales al productor.${depositText(order)}`);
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
      ? order.isSourcingOrder
        ? order.depositCents == null
          ? `Confirmamos el pago de ${order.number}. Puedes consultar su estado desde tu cuenta.`
          : `Confirmamos el adelanto de ${order.number}. Coordinamos la compra al productor, la documentación sanitaria y el transporte.${depositText(order)}`
        : `Confirmamos el pago de ${order.number}. Ya puedes ver el comprobante en el detalle del pedido.`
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
