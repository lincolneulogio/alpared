import { eq } from "drizzle-orm";
import { z } from "zod";

import { getSiteStaffSession } from "@/lib/admin/server-auth";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema/auth";
import { isSafeImageSource } from "@/lib/site/image-source";

const inputSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  phoneNumber: z.string().trim().max(30).optional(),
  image: z.string().trim().max(1000).nullable().refine((value) => value === null || isSafeImageSource(value)).optional(),
}).strict();

export async function GET() {
  const { session, error } = await getSiteStaffSession();
  if (error) return error;
  const [profile] = await db.select({ id: user.id, name: user.name, email: user.email, emailVerified: user.emailVerified, phoneNumber: user.phoneNumber, image: user.image, role: user.role, twoFactorEnabled: user.twoFactorEnabled, createdAt: user.createdAt })
    .from(user).where(eq(user.id, session.user.id)).limit(1);
  if (!profile) return Response.json({ error: "Usuario no encontrado" }, { status: 404 });
  return Response.json(profile, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  const { session, error } = await getSiteStaffSession();
  if (error) return error;
  const parsed = inputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Revisa los datos del perfil." }, { status: 400 });
  if (!Object.keys(parsed.data).length) return Response.json({ error: "Sin cambios" }, { status: 400 });
  const [updated] = await db.update(user).set(parsed.data).where(eq(user.id, session.user.id))
    .returning({ id: user.id, name: user.name, email: user.email, emailVerified: user.emailVerified, phoneNumber: user.phoneNumber, image: user.image, role: user.role, twoFactorEnabled: user.twoFactorEnabled, createdAt: user.createdAt });
  return Response.json(updated);
}
