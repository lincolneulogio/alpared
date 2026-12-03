import { ADMIN_PERMISSION_MODULES, DEFAULT_STAFF_MODULE_ACCESS, type AdminPermissionModule } from "@/lib/admin-permissions";

export type StaffPermissionMap = Record<AdminPermissionModule, boolean>;

export function parseStaffPermissions(value: unknown): StaffPermissionMap {
  if (!Array.isArray(value)) throw new Error("Respuesta de permisos inválida");
  const parsed = { ...DEFAULT_STAFF_MODULE_ACCESS };
  const found = new Set<AdminPermissionModule>();

  for (const entry of value) {
    if (typeof entry !== "object" || entry === null || !("module" in entry) || !("enabled" in entry)) continue;
    const moduleKey = entry.module;
    const enabled = entry.enabled;
    if (
      typeof moduleKey !== "string"
      || typeof enabled !== "boolean"
      || !ADMIN_PERMISSION_MODULES.some((item) => item.key === moduleKey)
    ) continue;
    parsed[moduleKey as AdminPermissionModule] = enabled;
    found.add(moduleKey as AdminPermissionModule);
  }

  if (found.size !== ADMIN_PERMISSION_MODULES.length) throw new Error("Faltan permisos de módulos en la respuesta");
  return parsed;
}
