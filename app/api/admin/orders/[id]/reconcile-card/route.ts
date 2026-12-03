import { eq } from "drizzle-orm";
import { after } from "next/server";
import { ulid } from "ulid";
import { z } from "zod";

import { getSiteStaffSession } from "@/app/api/admin/site/auth";
import { db } from "@/lib/db";
import { auditLog } from "@/lib/db/schema/audit";
import { userNotifications } from "@/lib/db/schema/account";
import { orders } from "@/lib/db/schema/orders";
import { logger } from "@/lib/logger";
import { sendPaymentResultEmail } from "@/lib/orders/customer-mail";
import { commitOrderInventory } from "@/lib/orders/inventory";
import { minStockOf, notifyLowStock, notifyStockShortages } from "@/lib/orders/stock-alerts";
import { getCulqiChargeForReconciliation } from "@/lib/payments/culqi";

const input = z.object({ chargeId: z.string().trim().regex(/^chr_(test|live)_[a-zA-Z0-9]+$/).max(80) }).strict();

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await getSiteStaffSession(true);
  if (error) return error;
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Ingresa un ID de cargo Culqi válido." }, { status: 400 });
  const { id } = await params;
  const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!order) return Response.json({ error: "Pedido no encontrado." }, { status: 404 });
  if (order.paymentStatus === "confirmado" && order.culqiChargeId === parsed.data.chargeId) {
    return Response.json({ ok: true });
  }
  if (order.sourcingStatus !== "confirmado" || order.paymentMethod !== "tarjeta" ||
      order.paymentStatus !== "pendiente" || order.status !== "pendiente" || !order.cardAttemptStatus) {
    return Response.json({ error: "El pedido no tiene un cobro pendiente de conciliación." }, { status: 409 });
  }

  let charge: Awaited<ReturnType<typeof getCulqiChargeForReconciliation>>;
  try {
    charge = await getCulqiChargeForReconciliation(parsed.data.chargeId);
  } catch (cause) {
    logger.error("No se pudo verificar el cargo Culqi para conciliación", {
      orderId: id, chargeId: parsed.data.chargeId, cause: cause instanceof Error ? cause.message : "error",
    });
    return Response.json({ error: "No se pudo verificar un cargo exitoso y sin reembolsos en Culqi. El pedido permanece bloqueado." }, { status: 409 });
  }
  if (charge.metadata.order_id !== id || charge.amount !== order.totalCents) {
    return Response.json({ error: "El cargo no corresponde a este pedido o su importe no coincide." }, { status: 409 });
  }

  const result = await db.transaction(async (tx) => {
    const [current] = await tx.select().from(orders).where(eq(orders.id, id)).for("update").limit(1);
    if (!current) return { error: "Pedido no encontrado.", status: 404 } as const;
    if (current.paymentStatus === "confirmado" && current.culqiChargeId === charge.id) return { alreadyConfirmed: true } as const;
    if (current.sourcingStatus !== "confirmado" || current.paymentMethod !== "tarjeta" ||
        current.paymentStatus !== "pendiente" || current.status !== "pendiente" || !current.cardAttemptStatus ||
        current.totalCents !== charge.amount) {
      return { error: "El pedido cambió durante la conciliación.", status: 409 } as const;
    }
    const stock = await commitOrderInventory(tx, id, session.user.name || session.user.email, await minStockOf(tx), {
      allowShortage: true,
    });
    await tx.update(orders).set({
      paymentStatus: "confirmado", paymentReference: charge.id, culqiChargeId: charge.id,
      paidAt: new Date(), status: "confirmado", cardAttemptStatus: null,
    }).where(eq(orders.id, id));
    await tx.insert(auditLog).values({
      id: ulid(), actorId: session.user.id, actorName: session.user.name,
      action: `Concilió el cargo ${charge.id} del pedido ${current.number} con Culqi`,
      module: "Pedidos",
    });
    if (current.userId) await tx.insert(userNotifications).values({
      id: ulid(), userId: current.userId, orderId: id, title: "Pago confirmado",
      text: `Confirmamos el pago de tu pedido ${current.number}.`,
      type: "pedidos", href: `/mi-cuenta/pedidos/${id}`,
    });
    return { order: current, stock } as const;
  });
  if ("error" in result) return Response.json({ error: result.error }, { status: result.status });
  if ("order" in result && result.order) {
    const confirmedOrder = result.order;
    const stock = result.stock;
    after(async () => {
      await notifyLowStock(stock.lowStock);
      await notifyStockShortages(confirmedOrder.number, stock.shortages);
    });
    after(async () => sendPaymentResultEmail({
      number: confirmedOrder.number, buyerName: confirmedOrder.buyerName,
      buyerEmail: confirmedOrder.buyerEmail, totalCents: confirmedOrder.totalCents,
      paymentStatus: "confirmado", accessPath: `/mi-cuenta/pedidos/${id}`,
      isSourcingOrder: true,
    }));
  }
  return Response.json({ ok: true });
}
