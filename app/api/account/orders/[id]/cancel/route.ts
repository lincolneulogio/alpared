import { eq } from "drizzle-orm";
import { after } from "next/server";

import { requireCustomerSession } from "@/app/api/account/auth";
import { db } from "@/lib/db";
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
        })
        .from(orders)
        .where(eq(orders.id, id))
        .for("update")
        .limit(1);
      if (!order || order.userId !== session.user.id) return null;

      planCustomerCancel(order);
      // Solo los pedidos antiguos pudieron descontar inventario propio.
      if (order.sourcingStatus === null) {
        await releaseOrderInventory(tx, id, session.user.name || session.user.email, "Cancelado por el cliente");
      }
      await tx.update(orders).set({ status: "cancelado" }).where(eq(orders.id, id));
      return { number: order.number };
    });

    if (!cancelled) return Response.json({ error: "Pedido no encontrado." }, { status: 404 });
    after(() => sendConfiguredAdminAlert(
      "orders",
      `Pedido ${cancelled.number} cancelado por el cliente`,
      `El cliente canceló el pedido ${cancelled.number} antes de pagar el adelanto. No hace falta comprar al productor.`,
    ));
    return Response.json({ id, status: "cancelado" });
  } catch (cause) {
    if (cause instanceof OrderOperationError) {
      return Response.json({ error: cause.message }, { status: cause.statusCode });
    }
    throw cause;
  }
}
