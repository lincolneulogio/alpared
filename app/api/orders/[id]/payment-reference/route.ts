import { eq } from "drizzle-orm";
import { z } from "zod";

import { requireCustomerSession } from "@/app/api/account/auth";
import { db } from "@/lib/db";
import { orders } from "@/lib/db/schema/orders";
import { invalidInput } from "@/lib/validations/errors";

const input = z.object({ reference: z.string().trim().min(1).max(120) }).strict();

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireCustomerSession();
  if (error) return error;
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidInput(parsed.error);
  const { id } = await params;
  const result = await db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, id)).for("update").limit(1);
    if (!order || order.userId !== session.user.id) return 404;
    if (order.sourcingStatus !== "confirmado" || order.status !== "pendiente" ||
      order.paymentStatus !== "pendiente" || (order.paymentMethod !== "yape" && order.paymentMethod !== "transferencia")) return 409;
    await tx.update(orders).set({ paymentReference: parsed.data.reference }).where(eq(orders.id, id));
    return 200;
  });
  if (result === 404) return Response.json({ error: "Pedido no encontrado." }, { status: 404 });
  if (result === 409) return Response.json({ error: "Este pedido no admite una referencia de pago." }, { status: 409 });
  return Response.json({ ok: true });
}
