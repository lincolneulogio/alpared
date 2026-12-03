import { desc } from "drizzle-orm";
import { z } from "zod";
import { ulid } from "ulid";

import { getSiteStaffSession } from "@/lib/admin/server-auth";
import { db } from "@/lib/db";
import { auditLog } from "@/lib/db/schema/audit";

const auditInput = z.object({
  action: z.string().trim().min(1).max(300),
  module: z.string().trim().min(1).max(80),
}).strict();

function formatDate(date: Date) {
  const day = date.toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric" });
  const time = date.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });
  return `${day} · ${time}`;
}

/** Solo SUPERADMIN puede leer el historial. */
export async function GET() {
  const { error } = await getSiteStaffSession(true);
  if (error) return error;

  const entries = await db.select({
    id: auditLog.id,
    user: auditLog.actorName,
    action: auditLog.action,
    module: auditLog.module,
    createdAt: auditLog.createdAt,
  }).from(auditLog).orderBy(desc(auditLog.createdAt)).limit(1000);

  return Response.json(entries.map((entry) => ({
    id: entry.id,
    user: entry.user,
    action: entry.action,
    module: entry.module,
    date: formatDate(entry.createdAt),
  })), { headers: { "Cache-Control": "no-store" } });
}

/** Cualquier miembro activo del personal registra sus propias acciones. */
export async function POST(request: Request) {
  const { session, error } = await getSiteStaffSession();
  if (error) return error;
  const parsed = auditInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Registro de auditoría inválido" }, { status: 400 });
  }

  const [entry] = await db.insert(auditLog).values({
    id: ulid(),
    actorId: session.user.id,
    actorName: session.user.name,
    action: parsed.data.action,
    module: parsed.data.module,
  }).returning({ id: auditLog.id, createdAt: auditLog.createdAt });

  return Response.json({ id: entry.id, date: formatDate(entry.createdAt) }, { status: 201 });
}
