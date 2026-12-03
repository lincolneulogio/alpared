import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/lib/db";
import { userNotifications } from "@/lib/db/schema/account";
import { requireCustomerSession } from "../auth";

const markReadInput = z.object({
  id: z.string().optional(), // if omitted → mark all
}).strict();

export async function GET() {
  const { session, error } = await requireCustomerSession();
  if (error) return error;

  const rows = await db
    .select()
    .from(userNotifications)
    .where(eq(userNotifications.userId, session.user.id))
    .orderBy(desc(userNotifications.createdAt));

  return Response.json(rows);
}

export async function PUT(request: Request) {
  const { session, error } = await requireCustomerSession();
  if (error) return error;

  const parsed = markReadInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const { id } = parsed.data;

  if (id) {
    await db
      .update(userNotifications)
      .set({ unread: false })
      .where(and(eq(userNotifications.id, id), eq(userNotifications.userId, session.user.id)));
  } else {
    await db
      .update(userNotifications)
      .set({ unread: false })
      .where(eq(userNotifications.userId, session.user.id));
  }

  return new Response(null, { status: 204 });
}
