import { and, eq } from "drizzle-orm";
import { ulid } from "ulid";
import { z } from "zod";

import { requireCustomerSession } from "@/app/api/account/auth";
import { db } from "@/lib/db";
import { cartItems, carts } from "@/lib/db/schema/commerce";
import { invalidInput } from "@/lib/validations/errors";

const lineInput = z.object({
  productId: z.string().trim().min(1).max(128),
  variantId: z.string().trim().max(128).optional().default(""),
  qty: z.number().int().min(1).max(10000),
}).strict();

const cartInput = z.object({ lines: z.array(lineInput).max(50) }).strict();

export async function GET() {
  const { session, error } = await requireCustomerSession();
  if (error || !session) return error;
  const [cart] = await db.select().from(carts).where(eq(carts.userId, session.user.id)).limit(1);
  if (!cart) return Response.json({ lines: [] });
  const lines = await db.select().from(cartItems).where(eq(cartItems.cartId, cart.id));
  return Response.json({
    lines: lines.map((line) => ({ productId: line.productId, variantId: line.variantId || null, qty: line.qty })),
  });
}

export async function PUT(request: Request) {
  const { session, error } = await requireCustomerSession();
  if (error || !session) return error;
  const parsed = cartInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidInput(parsed.error);

  await db.transaction(async (tx) => {
    let [cart] = await tx.select().from(carts).where(eq(carts.userId, session.user.id)).limit(1);
    if (!cart) {
      [cart] = await tx.insert(carts).values({ id: ulid(), userId: session.user.id }).returning();
    }
    if (!cart) return;
    await tx.delete(cartItems).where(eq(cartItems.cartId, cart.id));
    if (parsed.data.lines.length > 0) {
      await tx.insert(cartItems).values(parsed.data.lines.map((line) => ({
        id: ulid(),
        cartId: cart.id,
        productId: line.productId,
        variantId: line.variantId,
        qty: line.qty,
      })));
    }
    await tx.update(carts).set({ updatedAt: new Date() }).where(and(eq(carts.id, cart.id), eq(carts.userId, session.user.id)));
  });

  return Response.json({ ok: true });
}
