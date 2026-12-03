import { desc, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";
import { ulid } from "ulid";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { auditLog } from "@/lib/db/schema/audit";
import { user } from "@/lib/db/schema/auth";

const auditInput = z.object({
  action: z.string().trim().min(1).max(300),
  module: z.string().trim().min(1).max(80),
}).strict();

async function getActor() {
  const currentSession = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!currentSession) return { actor: null, error: Response.json({ error: "No autorizado" }, { status: 401 }) };

  const [actor] = await db.select({
    id: user.id,
    name: user.name,
    role: user.role,
    isActive: user.isActive,
  }).from(user).where(eq(user.id, currentSession.user.id)).limit(1);

  if (!actor || !actor.isActive || (actor.role !== "ADMIN" && actor.role !== "SUPERADMIN")) {
    return { actor: null, error: Response.json({ error: "No autorizado" }, { status: 403 }) };
  }
  return { actor, error: null };
}

function formatDate(date: Date) {
  const day = date.toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric" });
  const time = date.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });
  return `${day} · ${time}`;
}

export async function GET() {
  const { actor, error } = await getActor();
  if (error) return error;
  if (actor.role !== "SUPERADMIN") {
    return Response.json({ error: "Se requiere rol SUPERADMIN" }, { status: 403 });
  }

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

export async function POST(request: Request) {
  const { actor, error } = await getActor();
  if (error) return error;
  const parsed = auditInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Registro de auditoría inválido" }, { status: 400 });
  }

  const [entry] = await db.insert(auditLog).values({
    id: ulid(),
    actorId: actor.id,
    actorName: actor.name,
    action: parsed.data.action,
    module: parsed.data.module,
  }).returning({ id: auditLog.id, createdAt: auditLog.createdAt });

  return Response.json({ id: entry.id, date: formatDate(entry.createdAt) }, { status: 201 });
}
