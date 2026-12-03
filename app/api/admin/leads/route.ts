import { desc, eq } from "drizzle-orm";
import { z } from "zod";

import { requireSiteStaff as checkStaffAccess } from "@/app/api/admin/site/auth";
import { db } from "@/lib/db";
import { contactMessages } from "@/lib/db/schema/leads";

const statusInput = z.object({
  id: z.string().trim().min(1),
  status: z.enum(["pending", "in_progress", "resolved"]),
}).strict();

async function requireSiteStaff() {
  return checkStaffAccess({ module: "leads" });
}

export async function GET() {
  const error = await requireSiteStaff();
  if (error) return error;

  const messages = await db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt));
  return Response.json({ messages }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  const error = await requireSiteStaff();
  if (error) return error;

  const parsed = statusInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Actualización de consulta inválida" }, { status: 400 });

  const [message] = await db.update(contactMessages)
    .set({ status: parsed.data.status })
    .where(eq(contactMessages.id, parsed.data.id))
    .returning();
  if (!message) return Response.json({ error: "Consulta no encontrada" }, { status: 404 });
  return Response.json(message);
}
