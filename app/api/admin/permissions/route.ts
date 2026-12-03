
import { ulid } from "ulid";
import { z } from "zod";

import { getSiteStaffSession, readStaffModuleAccess } from "@/lib/admin/server-auth";
import {
  ADMIN_PERMISSION_KEYS,
  ADMIN_PERMISSION_MODULES,
} from "@/lib/admin-permissions";
import { db } from "@/lib/db";
import { adminModulePermissions } from "@/lib/db/schema/admin-permissions";
import { auditLog } from "@/lib/db/schema/audit";

const updateInput = z.object({
  permissions: z.array(z.object({
    module: z.enum(ADMIN_PERMISSION_KEYS),
    enabled: z.boolean(),
  }).strict()).length(ADMIN_PERMISSION_MODULES.length),
}).strict().refine(
  ({ permissions }) => new Set(permissions.map(({ module }) => module)).size === ADMIN_PERMISSION_MODULES.length,
  { message: "Debes enviar una configuración única para cada módulo", path: ["permissions"] },
);

async function readStaffPermissions() {
  const access = await readStaffModuleAccess();
  return ADMIN_PERMISSION_MODULES.map(({ key, label }) => ({ module: key, label, enabled: access[key] }));
}

export async function GET() {
  const { role, error } = await getSiteStaffSession();
  if (error) return error;

  const staffPermissions = await readStaffPermissions();
  const permissions = role === "SUPERADMIN"
    ? staffPermissions.map(({ module, label }) => ({ module, label, enabled: true }))
    : staffPermissions;
  return Response.json({ permissions, staffPermissions }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  const { session, error } = await getSiteStaffSession(true);
  if (error) return error;

  const parsed = updateInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "La matriz de permisos está incompleta o tiene módulos duplicados" }, { status: 400 });
  }

  const updatedAt = new Date();
  await db.transaction(async (tx) => {
    await tx.delete(adminModulePermissions);
    await tx.insert(adminModulePermissions).values(parsed.data.permissions.map(({ module, enabled }) => ({
      module,
      staffAccess: enabled,
      updatedAt,
    })));
    await tx.insert(auditLog).values({
      id: ulid(),
      actorId: session.user.id,
      actorName: session.user.name,
      action: "Actualizó los permisos de acceso por módulo para ADMIN",
      module: "Roles",
    });
  });

  return Response.json({ staffPermissions: await readStaffPermissions() }, { headers: { "Cache-Control": "no-store" } });
}
