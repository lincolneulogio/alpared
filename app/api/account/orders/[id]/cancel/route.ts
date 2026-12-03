import { eq, sql } from "drizzle-orm";
import { after } from "next/server";

import { requireCustomerSession } from "@/app/api/account/auth";
import { db } from "@/lib/db";
import { coupons } from "@/lib/db/schema/commerce";
import { orders } from "@/lib/db/schema/orders";
import { releaseOrderInventory } from "@/lib/orders/inventory";
import { OrderOperationError, planCustomerCancel } from "@/lib/orders/order-rules";
import { sendConfiguredAdminAlert } from "@/lib/site/alerts";

/** El cliente cancela sin costo su pedido mientras siga pendiente y sin pagar. */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireCustomerSession();
  if (error) return error;
  const { id } = await params;

  try {
    const cancelled = await db.transaction(async (tx) => {
      const [order] = await tx
        .select({
          userId: orders.userId,
          number: orders.number,
          status: orders.status,
          paymentStatus: orders.paymentStatus,
          paymentMethod: orders.paymentMethod,
          paymentReference: orders.paymentReference,
          sourcingStatus: orders.sourcingStatus,
          cardAttemptStatus: orders.cardAttemptStatus,
          couponCode: orders.couponCode,
        })
        .from(orders)
        .where(eq(orders.id, id))
        .for("update")
        .limit(1);
      if (!order || order.userId !== session.user.id) return null;

      const plan = planCustomerCancel(order);
      if (plan.releaseCoupon && order.couponCode) {
        await tx.update(coupons)
          .set({ usedCount: sql`greatest(${coupons.usedCount} - 1, 0)` })
          .where(sql`upper(${coupons.code}) = upper(${order.couponCode})`);
      }
      // Un pedido sin pagar no debería tener stock descontado; por si acaso, se devuelve.
      await releaseOrderInventory(tx, id, session.user.name || session.user.email, "Cancelado por el cliente");
      await tx.update(orders).set({ status: "cancelado" }).where(eq(orders.id, id));
      return { number: order.number };
    });

    if (!cancelled) return Response.json({ error: "Pedido no encontrado." }, { status: 404 });
    after(() => sendConfiguredAdminAlert(
      "orders",
      `Pedido ${cancelled.number} cancelado por el cliente`,
      `El cliente canceló el pedido ${cancelled.number} antes de pagarlo. No hace falta comprar al proveedor.`,
    ));
    return Response.json({ id, status: "cancelado" });
  } catch (cause) {
    if (cause instanceof OrderOperationError) {
      return Response.json({ error: cause.message }, { status: cause.statusCode });
    }
    throw cause;
  }
}
