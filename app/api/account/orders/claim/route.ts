import { and, isNull, sql } from "drizzle-orm";

import { requireCustomerSession } from "@/app/api/account/auth";
import { db } from "@/lib/db";
import { orders } from "@/lib/db/schema/orders";

export async function POST() {
  const { session, error } = await requireCustomerSession();
  if (error || !session) return error;
  const email = session.user.email.trim().toLowerCase();
  const linked = await db
    .update(orders)
    .set({ userId: session.user.id })
    .where(and(isNull(orders.userId), sql`lower(${orders.buyerEmail}) = ${email}`))
    .returning({ id: orders.id });
  return Response.json({ linked: linked.length });
}
