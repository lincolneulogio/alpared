/**
 * Módulos con permiso configurable para ADMIN y reglas de acceso compartidas
 * entre servidor (route handlers, páginas) y cliente (sidebar, paleta, vistas).
 */
export const ADMIN_PERMISSION_MODULES = [
  { key: "dashboard", label: "Dashboard", defaultStaffAccess: true },
  { key: "products", label: "Catálogo", defaultStaffAccess: true },
  { key: "categories", label: "Categorías", defaultStaffAccess: true },
  { key: "orders", label: "Pedidos, pagos, envíos y estadísticas", defaultStaffAccess: true },
  { key: "finance", label: "Finanzas: resultados, costos fijos y punto de equilibrio", defaultStaffAccess: false },
  { key: "clients", label: "Clientes", defaultStaffAccess: true },
  { key: "suppliers", label: "Proveedores", defaultStaffAccess: false },
  { key: "leads", label: "Consultas, newsletter y campañas", defaultStaffAccess: true },
  { key: "site", label: "Contenido, banners, preguntas frecuentes y valoraciones", defaultStaffAccess: true },
  { key: "notifications", label: "Notificaciones", defaultStaffAccess: true },
] as const;

export type AdminPermissionModule = (typeof ADMIN_PERMISSION_MODULES)[number]["key"];

export const ADMIN_PERMISSION_KEYS = ADMIN_PERMISSION_MODULES.map(({ key }) => key) as [
  AdminPermissionModule,
  ...AdminPermissionModule[],
];

export const DEFAULT_STAFF_MODULE_ACCESS = Object.fromEntries(
  ADMIN_PERMISSION_MODULES.map(({ key, defaultStaffAccess }) => [key, defaultStaffAccess]),
) as Record<AdminPermissionModule, boolean>;

export type AdminRole = "ADMIN" | "SUPERADMIN";
export type ModulePermissionMap = Partial<Record<AdminPermissionModule, boolean>>;

/** Requisito de acceso de una página o acción: un módulo (o varios) o solo SUPERADMIN. */
export type AdminAccess =
  | { module: AdminPermissionModule | readonly AdminPermissionModule[] }
  | "superadmin";

export function isAdminRole(role: unknown): role is AdminRole {
  return role === "ADMIN" || role === "SUPERADMIN";
}

/** SUPERADMIN accede a todo; ADMIN solo a los módulos habilitados (deny by default). */
export function hasModuleAccess(
  role: string | null | undefined,
  permissions: ModulePermissionMap | null | undefined,
  module: AdminPermissionModule | readonly AdminPermissionModule[],
): boolean {
  if (role === "SUPERADMIN") return true;
  if (role !== "ADMIN" || !permissions) return false;
  const modules: readonly AdminPermissionModule[] = typeof module === "string" ? [module] : module;
  return modules.some((key) => permissions[key] === true);
}

export function canAccess(
  role: string | null | undefined,
  permissions: ModulePermissionMap | null | undefined,
  access: AdminAccess,
): boolean {
  if (access === "superadmin") return role === "SUPERADMIN";
  return hasModuleAccess(role, permissions, access.module);
}

/** Completa los permisos guardados con los valores por defecto de cada módulo. */
export function withDefaultModuleAccess(
  saved: ReadonlyMap<string, boolean>,
): Record<AdminPermissionModule, boolean> {
  return Object.fromEntries(
    ADMIN_PERMISSION_MODULES.map(({ key }) => [key, saved.get(key) ?? DEFAULT_STAFF_MODULE_ACCESS[key]]),
  ) as Record<AdminPermissionModule, boolean>;
}
