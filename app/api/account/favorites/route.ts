import { and, desc, eq } from "drizzle-orm";
import { ulid } from "ulid";
import { z } from "zod";

import { db } from "@/lib/db";
import { userFavorites } from "@/lib/db/schema/account";
import { requireCustomerSession } from "../auth";

const toggleInput = z.object({
  productId: z.string().trim().min(1).max(128),
}).strict();

export async function GET() {
  const { session, error } = await requireCustomerSession();
  if (error) return error;

  const rows = await db
    .select({ productId: userFavorites.productId })
    .from(userFavorites)
    .where(eq(userFavorites.userId, session.user.id))
    .orderBy(desc(userFavorites.createdAt));

  return Response.json(rows.map((r) => r.productId));
}

export async function POST(request: Request) {
  const { session, error } = await requireCustomerSession();
  if (error) return error;

  const parsed = toggleInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "productId requerido" }, { status: 400 });
  }

  const { productId } = parsed.data;

  // Check if exists
  const [existing] = await db
    .select({ id: userFavorites.id })
    .from(userFavorites)
    .where(and(eq(userFavorites.userId, session.user.id), eq(userFavorites.productId, productId)))
    .limit(1);

  if (existing) {
    // Toggle off
    await db
      .delete(userFavorites)
      .where(and(eq(userFavorites.userId, session.user.id), eq(userFavorites.productId, productId)));
    return Response.json({ productId, favorite: false });
  }

  // Toggle on
  const [inserted] = await db
    .insert(userFavorites)
    .values({ id: ulid(), userId: session.user.id, productId })
    .onConflictDoNothing({ target: [userFavorites.userId, userFavorites.productId] })
    .returning({ id: userFavorites.id });
  return Response.json({ productId, favorite: true }, { status: inserted ? 201 : 200 });
}
