import { and, eq, isNull } from "drizzle-orm";
import { headers } from "next/headers";
import { after } from "next/server";
import { AbortError } from "p-retry";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { requireCustomerSession } from "@/app/api/account/auth";
import { db } from "@/lib/db";
import { orders } from "@/lib/db/schema/orders";
import { sendPaymentResultEmail } from "@/lib/orders/customer-mail";
import { createCulqiCharge } from "@/lib/payments/culqi";
import { logger } from "@/lib/logger";
import { firstChargeCents } from "@/lib/orders/payment-plan";

const payInput = z.object({ token: z.string().trim().min(8).max(80) }).strict();

/** Cobra con Culqi el adelanto del 50 % de un pedido con disponibilidad confirmada. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = payInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "El token de Culqi es inválido." }, { status: 400 });

  const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!order) return Response.json({ error: "Pedido no encontrado" }, { status: 404 });

  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!order.userId || session?.user?.id !== order.userId) return Response.json({ error: "Pedido no encontrado" }, { status: 404 });
  const customer = await requireCustomerSession();
  if (customer.error) return customer.error;
  if (order.paymentMethod !== "tarjeta") return Response.json({ error: "Este pedido no se paga con tarjeta." }, { status: 409 });
  if (order.paymentStatus === "confirmado") return Response.json({ ok: true, chargeId: order.culqiChargeId });
  if (order.paymentStatus !== "pendiente" || order.status === "cancelado") {
    return Response.json({ error: "El pedido ya no admite un pago." }, { status: 409 });
  }
  const [reserved] = await db.update(orders).set({ cardAttemptStatus: "procesando" }).where(and(
    eq(orders.id, id),
    eq(orders.sourcingStatus, "confirmado"),
    eq(orders.paymentStatus, "pendiente"),
    eq(orders.status, "pendiente"),
    isNull(orders.cardAttemptStatus),
  )).returning({ id: orders.id });
  if (!reserved) return Response.json({ error: "La disponibilidad no está confirmada o existe un cobro pendiente de revisión. Contacta a AlpaRed antes de volver a pagar." }, { status: 409 });

  const [firstName, ...rest] = order.buyerName.split(" ");
  let chargeId: string;
  try {
    chargeId = await createCulqiCharge({
      amountCents: firstChargeCents(order),
      email: order.buyerEmail,
      token: parsed.data.token,
      description: order.depositCents === null ? `Pedido ${order.number}` : `Adelanto 50 % del pedido ${order.number}`,
      orderId: order.id,
      firstName: firstName || order.buyerName,
      lastName: rest.join(" ") || firstName || "Cliente",
      address: order.shippingAddress,
      city: order.shippingDistrict,
      phone: order.buyerPhone,
    }, { retries: 0 });
  } catch (cause) {
    logger.error("Culqi rechazó el cargo", { orderId: order.id, cause: cause instanceof Error ? cause.message : "error" });
    // Culqi usa errores 4xx para rechazos definitivos (la compra no se realizó).
    // Solo los resultados ambiguos de red/servidor deben bloquear reintentos.
    const definitive = cause instanceof AbortError;
    await db.update(orders).set({ cardAttemptStatus: definitive ? null : "revision" }).where(and(
      eq(orders.id, order.id), eq(orders.paymentStatus, "pendiente"), eq(orders.cardAttemptStatus, "procesando"),
    ));
    if (definitive) {
      return Response.json({
        error: cause.message || "Culqi rechazó el pago. Revisa los datos o intenta con otra tarjeta.",
      }, { status: 402 });
    }
    return Response.json({ error: "No pudimos verificar el resultado del cobro. No intentes pagar de nuevo; contacta a AlpaRed para conciliarlo." }, { status: 409 });
  }

  try {
    await db.transaction(async (tx) => {
      const [current] = await tx.select().from(orders).where(eq(orders.id, order.id)).for("update").limit(1);
      if (!current) throw new Error("El pedido no existe después del cargo.");
      if (current.paymentStatus === "confirmado") {
        if (current.culqiChargeId !== chargeId) throw new Error("El pedido ya tiene otro cargo confirmado.");
        return;
      }
      await tx.update(orders).set({
        paymentStatus: "confirmado",
        paymentReference: chargeId,
        culqiChargeId: chargeId,
        paidAt: new Date(),
        status: current.status === "pendiente" ? "confirmado" : current.status,
        cardAttemptStatus: null,
      }).where(eq(orders.id, order.id));
    });
  } catch (cause) {
    logger.error("Cargo Culqi requiere conciliación tras error de registro", {
      orderId: order.id, chargeId, cause: cause instanceof Error ? cause.message : "error",
    });
    return Response.json({ error: "El resultado del pago está en revisión. No vuelvas a pagar; contacta a AlpaRed." }, { status: 409 });
  }

  after(() => sendPaymentResultEmail({
    number: order.number,
    buyerName: order.buyerName,
    buyerEmail: order.buyerEmail,
    totalCents: order.totalCents,
    paymentStatus: "confirmado",
    depositCents: order.depositCents,
    accessPath: `/mi-cuenta/pedidos/${encodeURIComponent(order.id)}`,
  }));

  return Response.json({ ok: true, chargeId });
}
