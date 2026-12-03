import "server-only";

import { and, eq, isNull, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { user } from "@/lib/db/schema/auth";
import { orders } from "@/lib/db/schema/orders";

export async function claimGuestOrdersForUser(userId: string): Promise<void> {
  const [account] = await db
    .select({ email: user.email, emailVerified: user.emailVerified })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);

  if (!account?.emailVerified) return;

  const email = account.email.trim().toLowerCase();
  await db
    .update(orders)
    .set({ userId })
    .where(and(isNull(orders.userId), sql`lower(${orders.buyerEmail}) = ${email}`));
}
