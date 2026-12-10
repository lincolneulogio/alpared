import { createHash, timingSafeEqual } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { headers } from "next/headers";
import { after } from "next/server";
import { AbortError } from "p-retry";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { requireCustomerSession } from "@/app/api/account/auth";
import { db } from "@/lib/db";
import { orders } from "@/lib/db/schema/orders";
import { commitOrderInventory, InsufficientStockError, type StockCommitResult } from "@/lib/orders/inventory";
import { minStockOf, notifyLowStock, notifyStockShortages } from "@/lib/orders/stock-alerts";
import { issueFiscalDocument } from "@/lib/orders/fiscal";
import { sendPaymentResultEmail } from "@/lib/orders/customer-mail";
import { createCulqiCharge, refundCulqiCharge } from "@/lib/payments/culqi";
import { logger } from "@/lib/logger";
import { firstChargeCents } from "@/lib/orders/payment-plan";

const payInput = z.object({ token: z.string().trim().min(8).max(80) }).strict();

function matchesConfirmationToken(token: string | null, storedHash: string | null) {
  if (!token || !storedHash || !/^[a-f0-9]{64}$/i.test(storedHash)) return false;
  const candidate = createHash("sha256").update(token).digest();
  const expected = Buffer.from(storedHash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = payInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "El token de Culqi es inválido." }, { status: 400 });

  const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!order) return Response.json({ error: "Pedido no encontrado" }, { status: 404 });

  const bearer = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(request.headers.get("authorization") ?? "")?.[1] ?? null;
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  const allowed = order.sourcingStatus === null
    ? matchesConfirmationToken(bearer, order.confirmationTokenHash) || session?.user?.id === order.userId
    : session?.user?.id === order.userId && Boolean(order.userId);
  if (!allowed) return Response.json({ error: "Pedido no encontrado" }, { status: 404 });
  if (order.sourcingStatus !== null) {
    const customer = await requireCustomerSession();
    if (customer.error) return customer.error;
  }
  if (order.paymentMethod !== "tarjeta") return Response.json({ error: "Este pedido no se paga con tarjeta." }, { status: 409 });
  if (order.paymentStatus === "confirmado") return Response.json({ ok: true, chargeId: order.culqiChargeId });
  if (order.paymentStatus !== "pendiente" || order.status === "cancelado") {
    return Response.json({ error: "El pedido ya no admite un pago." }, { status: 409 });
  }
  if (order.sourcingStatus !== null) {
    const [reserved] = await db.update(orders).set({ cardAttemptStatus: "procesando" }).where(and(
      eq(orders.id, id),
      eq(orders.sourcingStatus, "confirmado"),
      eq(orders.paymentStatus, "pendiente"),
      eq(orders.status, "pendiente"),
      isNull(orders.cardAttemptStatus),
    )).returning({ id: orders.id });
    if (!reserved) return Response.json({ error: "La disponibilidad no está confirmada o existe un cobro pendiente de revisión. Contacta a AlpaRed antes de volver a pagar." }, { status: 409 });
  }

  // Bajo pedido se cobra el adelanto del 50 %; los pedidos antiguos, el total.
  const chargeCents = order.sourcingStatus === null ? order.totalCents : firstChargeCents(order);
  const [firstName, ...rest] = order.buyerName.split(" ");
  let chargeId: string;
  try {
    chargeId = await createCulqiCharge({
      amountCents: chargeCents,
      email: order.buyerEmail,
      token: parsed.data.token,
      description: order.depositCents === null ? `Pedido ${order.number}` : `Adelanto 50 % del pedido ${order.number}`,
      orderId: order.id,
      firstName: firstName || order.buyerName,
      lastName: rest.join(" ") || firstName || "Cliente",
      address: order.shippingAddress,
      city: order.shippingDistrict,
      phone: order.buyerPhone,
    }, order.sourcingStatus === null ? {} : { retries: 0 });
  } catch (cause) {
    logger.error("Culqi rechazó el cargo", { orderId: order.id, cause: cause instanceof Error ? cause.message : "error" });
    // Culqi usa errores 4xx para rechazos definitivos (la compra no se realizó).
    // Solo los resultados ambiguos de red/servidor deben bloquear reintentos.
    if (cause instanceof AbortError) {
      if (order.sourcingStatus !== null) {
        await db.update(orders).set({ cardAttemptStatus: null }).where(and(
          eq(orders.id, order.id), eq(orders.paymentStatus, "pendiente"), eq(orders.cardAttemptStatus, "procesando"),
        ));
      }
      return Response.json({
        error: cause.message || "Culqi rechazó el pago. Revisa los datos o intenta con otra tarjeta.",
      }, { status: 402 });
    }
    if (order.sourcingStatus !== null) {
      await db.update(orders).set({ cardAttemptStatus: "revision" }).where(and(
        eq(orders.id, order.id), eq(orders.paymentStatus, "pendiente"), eq(orders.cardAttemptStatus, "procesando"),
      ));
      return Response.json({ error: "No pudimos verificar el resultado del cobro. No intentes pagar de nuevo; contacta a AlpaRed para conciliarlo." }, { status: 409 });
    }
    return Response.json({ error: cause instanceof Error ? cause.message : "No se pudo cobrar la tarjeta." }, { status: 402 });
  }

  let stock: StockCommitResult | null = null;
  try {
    stock = await db.transaction(async (tx) => {
      const [current] = await tx.select().from(orders).where(eq(orders.id, order.id)).for("update").limit(1);
      if (!current) throw new Error("El pedido no existe después del cargo.");
      if (current.paymentStatus === "confirmado") {
        if (current.culqiChargeId !== chargeId) throw new Error("El pedido ya tiene otro cargo confirmado.");
        return null;
      }
      // Solo los pedidos antiguos consumen inventario propio; bajo pedido no hay stock.
      const committed = current.sourcingStatus === null
        ? await commitOrderInventory(tx, order.id, "Culqi", await minStockOf(tx))
        : null;
      await tx.update(orders).set({
        paymentStatus: "confirmado",
        paymentReference: chargeId,
        culqiChargeId: chargeId,
        paidAt: new Date(),
        status: current.status === "pendiente" ? "confirmado" : current.status,
        cardAttemptStatus: null,
      }).where(eq(orders.id, order.id));
      if (current.sourcingStatus === null) await issueFiscalDocument(tx, order.id);
      return committed;
    });
  } catch (cause) {
    if (order.sourcingStatus !== null) {
      logger.error("Cargo Culqi requiere conciliación tras error de registro", {
        orderId: order.id, chargeId, cause: cause instanceof Error ? cause.message : "error",
      });
      return Response.json({ error: "El resultado del pago está en revisión. No vuelvas a pagar; contacta a AlpaRed." }, { status: 409 });
    }
    if (cause instanceof InsufficientStockError) {
      try {
        await refundCulqiCharge({
          chargeId,
          amountCents: order.totalCents,
          reason: "Stock agotado al confirmar pedido",
        });
        logger.info("Cargo en Culqi revertido automáticamente por stock insuficiente", {
          orderId: order.id,
          chargeId,
        });
        return Response.json(
          {
            error: `${cause.message} El cobro fue reembolsado automáticamente a tu tarjeta.`,
          },
          { status: 409 },
        );
      } catch (refundError) {
        logger.error("No se pudo reembolsar automáticamente el cargo en Culqi", {
          orderId: order.id,
          chargeId,
          cause: refundError instanceof Error ? refundError.message : "error",
        });
        return Response.json(
          {
            error: `${cause.message} El cargo en Culqi quedó creado (${chargeId}) y pasará a revisión para su devolución.`,
          },
          { status: 409 },
        );
      }
    }
    throw cause;
  }

  after(async () => {
    if (stock) {
      await notifyLowStock(stock.lowStock);
      await notifyStockShortages(order.number, stock.shortages);
    }
    await sendPaymentResultEmail({
      number: order.number,
      buyerName: order.buyerName,
      buyerEmail: order.buyerEmail,
      totalCents: order.totalCents,
      paymentStatus: "confirmado",
      isSourcingOrder: order.sourcingStatus !== null,
      depositCents: order.depositCents,
      accessPath: order.sourcingStatus !== null
        ? `/mi-cuenta/pedidos/${encodeURIComponent(order.id)}`
        : `/checkout/confirmacion?id=${encodeURIComponent(order.id)}#${encodeURIComponent(bearer ?? "")}`,
    });
  });

  return Response.json({ ok: true, chargeId });
}
