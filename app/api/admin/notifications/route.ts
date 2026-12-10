import { eq } from "drizzle-orm";

import { ulid } from "ulid";
import { z } from "zod";


import { db } from "@/lib/db";
import { getSiteStaffSession } from "@/lib/admin/server-auth";
import { adminNotificationReads } from "@/lib/db/schema/account";

const markReadInput = z.object({
  ids: z.array(z.string().trim().min(1).max(200)).max(500),
}).strict();


export async function GET() {
  const { session, error } = await getSiteStaffSession({ permission: ["notifications.view", "notifications.update"] });
  if (error) return error;
  if (!session) return Response.json({ error: "No autorizado" }, { status: 401 });

  const rows = await db
    .select({ notificationId: adminNotificationReads.notificationId })
    .from(adminNotificationReads)
    .where(eq(adminNotificationReads.userId, session.user.id));

  return Response.json(
    { ids: rows.map((row) => row.notificationId) },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const { session, error } = await getSiteStaffSession({ permission: "notifications.update" });
  if (error) return error;
  if (!session) return Response.json({ error: "No autorizado" }, { status: 401 });

  const parsed = markReadInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Datos de lectura inválidos" }, { status: 400 });
  }

  const ids = [...new Set(parsed.data.ids)];
  if (ids.length > 0) {
    await db
      .insert(adminNotificationReads)
      .values(ids.map((notificationId) => ({
        id: ulid(),
        userId: session.user.id,
        notificationId,
      })))
      .onConflictDoNothing({ target: [adminNotificationReads.userId, adminNotificationReads.notificationId] });
  }

  return Response.json({ ids });
}
