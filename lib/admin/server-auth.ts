import { eq } from "drizzle-orm";
import { headers } from "next/headers";

import {
  canAccess,
  isAdminRole,
  withDefaultPermissionAccess,
  type AdminAccess,
  type AdminPermissionKey,
  type AdminPermissionMap,
  type AdminRole,
} from "@/lib/admin-permissions";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { adminModulePermissions } from "@/lib/db/schema/admin-permissions";
import { user } from "@/lib/db/schema/auth";

type StaffSession = NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>;

export interface AdminViewer {
  session: StaffSession;
  role: AdminRole;
  /** Permisos efectivos: SUPERADMIN tiene todos los módulos habilitados. */
  permissions: Record<AdminPermissionKey, boolean>;
}

/**
 * Requisito de un endpoint:
 * - `false` (por defecto): cualquier ADMIN o SUPERADMIN activo.
 * - `true`: solo SUPERADMIN.
 * - `{ permission }`: SUPERADMIN o ADMIN con alguna capacidad habilitada.
 */
export type SiteStaffRequirement = boolean
  | { permission: AdminPermissionKey | readonly AdminPermissionKey[] }
  | { module: import("@/lib/admin-permissions").AdminPermissionModule | readonly import("@/lib/admin-permissions").AdminPermissionModule[] };

type SiteStaffSessionResult =
  | { session: StaffSession; role: AdminRole; error: null }
  | { session: null; role: null; error: Response };

/** Permisos configurados para ADMIN, completados con los valores por defecto. */
export async function readStaffPermissionAccess(): Promise<Record<AdminPermissionKey, boolean>> {
  const rows = await db.select({
    module: adminModulePermissions.module,
    staffAccess: adminModulePermissions.staffAccess,
  }).from(adminModulePermissions);
  return withDefaultPermissionAccess(new Map(rows.map(({ module, staffAccess }) => [module, staffAccess])));
}

type ViewerResult =
  | { viewer: AdminViewer; status: null; error: null }
  | { viewer: null; status: 401 | 403; error: string };

export const TWO_FACTOR_REQUIRED_ERROR = "Activa la verificación en dos pasos para usar el panel.";

async function resolveViewer(requestHeaders?: Headers): Promise<ViewerResult> {
  const session = await auth.api.getSession({ headers: requestHeaders ?? await headers() }).catch(() => null);
  if (!session) return { viewer: null, status: 401, error: "No autorizado" };
  const [account] = await db.select({ role: user.role, isActive: user.isActive, twoFactorEnabled: user.twoFactorEnabled })
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1);
  if (!account?.isActive || !isAdminRole(account.role)) return { viewer: null, status: 403, error: "No autorizado" };
  // El personal debe tener activa la verificación en dos pasos antes de operar el panel.
  if (!account.twoFactorEnabled) return { viewer: null, status: 403, error: TWO_FACTOR_REQUIRED_ERROR };

  const staffAccess = await readStaffPermissionAccess();
  const permissions = account.role === "SUPERADMIN"
    ? (Object.fromEntries(Object.keys(staffAccess).map((key) => [key, true])) as Record<AdminPermissionKey, boolean>)
    : staffAccess;
  return { viewer: { session, role: account.role, permissions }, status: null, error: null };
}

/** Sesión de personal activo con sus permisos efectivos, o null si no aplica. */
export async function getAdminViewer(): Promise<AdminViewer | null> {
  return (await resolveViewer()).viewer;
}

function requirementToAccess(requirement: SiteStaffRequirement): AdminAccess | null {
  if (requirement === true) return "superadmin";
  if (requirement === false) return null;
  return "permission" in requirement ? { permission: requirement.permission } : { module: requirement.module };
}

function deny(status: 401 | 403, error: string): SiteStaffSessionResult {
  return { session: null, role: null, error: Response.json({ error }, { status }) };
}

/** `requestHeaders` permite usarlo fuera del contexto de `next/headers` (p. ej. middleware de UploadThing). */
export async function getSiteStaffSession(
  requirement: SiteStaffRequirement = false,
  requestHeaders?: Headers,
): Promise<SiteStaffSessionResult> {
  const { viewer, status, error } = await resolveViewer(requestHeaders);
  if (!viewer) return deny(status, error);

  const access = requirementToAccess(requirement);
  if (access && !canAccess(viewer.role, viewer.permissions, access)) {
    return deny(403, access === "superadmin" ? "Se requiere rol SUPERADMIN" : "No tienes acceso al módulo solicitado");
  }
  return { session: viewer.session, role: viewer.role, error: null };
}

/** Variante corta para handlers que solo necesitan saber si hay error. */
export async function requireSiteStaff(requirement: SiteStaffRequirement = false): Promise<Response | null> {
  return (await getSiteStaffSession(requirement)).error;
}
