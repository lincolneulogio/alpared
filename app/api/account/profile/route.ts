import { eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/lib/db";
import { user } from "@/lib/db/schema/auth";
import { requireCustomerSession } from "../auth";

const profileInput = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  phoneNumber: z.string().trim().max(30).optional(),
}).strict();

export async function GET() {
  const { session, error } = await requireCustomerSession();
  if (error) return error;

  const [row] = await db
    .select({ id: user.id, name: user.name, email: user.email, emailVerified: user.emailVerified, phoneNumber: user.phoneNumber, image: user.image })
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1);

  if (!row) return Response.json({ error: "Usuario no encontrado" }, { status: 404 });
  return Response.json(row);
}

export async function PUT(request: Request) {
  const { session, error } = await requireCustomerSession();
  if (error) return error;

  const parsed = profileInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Datos inválidos", details: parsed.error.flatten() }, { status: 400 });
  }

  const updates: Partial<{ name: string; phoneNumber: string }> = {};
  if (parsed.data.name !== undefined) updates.name = parsed.data.name;
  if (parsed.data.phoneNumber !== undefined) updates.phoneNumber = parsed.data.phoneNumber;

  if (Object.keys(updates).length === 0) {
    return Response.json({ error: "Sin cambios" }, { status: 400 });
  }

  const [updated] = await db
    .update(user)
    .set(updates)
    .where(eq(user.id, session.user.id))
    .returning({ id: user.id, name: user.name, email: user.email, emailVerified: user.emailVerified, phoneNumber: user.phoneNumber, image: user.image });

  return Response.json(updated);
}
