import { eq, inArray } from "drizzle-orm";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { DEFAULT_STAFF_MODULE_ACCESS, type AdminPermissionModule } from "@/lib/admin-permissions";
import { db } from "@/lib/db";
import { adminModulePermissions } from "@/lib/db/schema/admin-permissions";
import { user } from "@/lib/db/schema/auth";

type StaffSession = NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>;
type StaffRole = "ADMIN" | "SUPERADMIN";
export type SiteStaffRequirement = boolean | { module: AdminPermissionModule | readonly AdminPermissionModule[] };
type SiteStaffSessionResult =
  | { session: StaffSession; role: StaffRole; error: null }
  | { session: null; role: null; error: Response };

export async function getSiteStaffSession(requirement: SiteStaffRequirement = false): Promise<SiteStaffSessionResult> {
  const superadminOnly = typeof requirement === "boolean" && requirement;
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session) return { session: null, role: null, error: Response.json({ error: "No autorizado" }, { status: 401 }) };

  const [account] = await db.select({ role: user.role, isActive: user.isActive })
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1);
  if (!account || !account.isActive || (account.role !== "ADMIN" && account.role !== "SUPERADMIN")) {
    return { session: null, role: null, error: Response.json({ error: "No autorizado" }, { status: 403 }) };
  }
  if (superadminOnly && account.role !== "SUPERADMIN") {
    return { session: null, role: null, error: Response.json({ error: "Se requiere rol SUPERADMIN" }, { status: 403 }) };
  }
  if (typeof requirement !== "boolean" && account.role === "ADMIN") {
    const requiredModules = typeof requirement.module === "string" ? [requirement.module] : [...requirement.module];
    const storedPermissions = await db.select({
      module: adminModulePermissions.module,
      staffAccess: adminModulePermissions.staffAccess,
    })
      .from(adminModulePermissions)
      .where(inArray(adminModulePermissions.module, requiredModules));
    const accessByModule = new Map(storedPermissions.map(({ module, staffAccess }) => [module, staffAccess]));
    const hasAccess = requiredModules.some((module) =>
      accessByModule.get(module) ?? DEFAULT_STAFF_MODULE_ACCESS[module],
    );
    if (!hasAccess) {
      return { session: null, role: null, error: Response.json({ error: "No tienes acceso al módulo solicitado" }, { status: 403 }) };
    }
  }
  return { session, role: account.role, error: null };
}

export async function requireSiteStaff(requirement: SiteStaffRequirement = false) {
  return (await getSiteStaffSession(requirement)).error;
}
