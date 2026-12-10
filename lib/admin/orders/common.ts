import { and, eq, isNull } from "drizzle-orm";
import { ulid } from "ulid";

import { userNotifications, userPrefs } from "@/lib/db/schema/account";
import { auditLog } from "@/lib/db/schema/audit";
import { orderItems } from "@/lib/db/schema/orders";
import { InsufficientStockError } from "@/lib/orders/inventory";
import { OrderOperationError } from "@/lib/orders/order-rules";
import { SourcingRuleError } from "@/lib/orders/sourcing-rules";
import type { DbTransaction } from "@/lib/orders/db-transaction";

/** Miembro del equipo que realiza un cambio, para inventario y auditoría. */
export interface OrderActor {
  id: string;
  name: string;
}

/** Deja constancia en la auditoría, dentro de la misma transacción del cambio. */
export async function recordOrderAudit(tx: DbTransaction, actor: OrderActor, action: string): Promise<void> {
  await tx.insert(auditLog).values({ id: ulid(), actorId: actor.id, actorName: actor.name, action, module: "Pedidos" });
}

/** Traduce errores de dominio de pedidos a respuesta HTTP; null si no es uno de ellos. */
export function orderErrorResponse(error: unknown): Response | null {
  if (error instanceof OrderOperationError || error instanceof SourcingRuleError) {
    return Response.json({ error: error.message }, { status: error.statusCode });
  }
  if (error instanceof InsufficientStockError) {
    return Response.json({ error: error.message }, { status: 409 });
  }
  return null;
}

export async function assertSupplierPurchasesRecorded(tx: DbTransaction, orderId: string): Promise<void> {
  const [unrecorded] = await tx.select({ id: orderItems.id }).from(orderItems)
    .where(and(eq(orderItems.orderId, orderId), isNull(orderItems.supplierPurchasedAt))).limit(1);
  if (unrecorded) throw new OrderOperationError("Registra el anticipo al productor de todas las líneas antes de enviar el pedido.", 409);
}

/** Crea la notificación en la cuenta del cliente, salvo que haya desactivado los avisos de estado. */
export async function notifyOrderCustomer(
  tx: DbTransaction,
  userId: string,
  orderId: string,
  notification: { title: string; text: string },
): Promise<void> {
  const [prefs] = await tx
    .select({ prefs: userPrefs.prefs })
    .from(userPrefs)
    .where(eq(userPrefs.userId, userId))
    .limit(1);
  const preferences = prefs?.prefs as Record<string, boolean> | undefined;
  if (preferences?.estado === false) return;
  await tx.insert(userNotifications).values({
    id: ulid(),
    userId,
    orderId,
    ...notification,
    type: "pedidos",
  });
}
