import { and, eq, sql } from "drizzle-orm";
import { ulid } from "ulid";
import { z } from "zod";

import { requireCustomerSession } from "@/app/api/account/auth";
import { db } from "@/lib/db";
import { userFavorites } from "@/lib/db/schema/account";

const mergeInput = z.object({
  productIds: z.array(z.string().trim().min(1).max(128)).max(100),
}).strict();

export async function POST(request: Request) {
  const { session, error } = await requireCustomerSession();
  if (error || !session) return error;
  const parsed = mergeInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Favoritos inválidos" }, { status: 400 });

  const unique = [...new Set(parsed.data.productIds)];
  if (unique.length > 0) {
    await db.insert(userFavorites).values(unique.map((productId) => ({
      id: ulid(),
      userId: session.user.id,
      productId,
    }))).onConflictDoNothing({ target: [userFavorites.userId, userFavorites.productId] });
  }

  const rows = await db
    .select({ productId: userFavorites.productId })
    .from(userFavorites)
    .where(and(eq(userFavorites.userId, session.user.id), sql`true`));
  return Response.json(rows.map((row) => row.productId));
}
