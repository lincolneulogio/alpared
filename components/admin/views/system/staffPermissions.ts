import { ADMIN_PERMISSION_CAPABILITIES, DEFAULT_STAFF_PERMISSION_ACCESS, type AdminPermissionKey } from "@/lib/admin-permissions";

export type StaffPermissionMap = Record<AdminPermissionKey, boolean>;

export function parseStaffPermissions(value: unknown): StaffPermissionMap {
  if (!Array.isArray(value)) throw new Error("Respuesta de permisos inválida");
  const parsed = { ...DEFAULT_STAFF_PERMISSION_ACCESS };
  const found = new Set<AdminPermissionKey>();

  for (const entry of value) {
    if (typeof entry !== "object" || entry === null || !("permission" in entry) || !("enabled" in entry)) continue;
    const permissionKey = entry.permission;
    const enabled = entry.enabled;
    if (
      typeof permissionKey !== "string"
      || typeof enabled !== "boolean"
      || !ADMIN_PERMISSION_CAPABILITIES.some((item) => item.key === permissionKey)
    ) continue;
    parsed[permissionKey as AdminPermissionKey] = enabled;
    found.add(permissionKey as AdminPermissionKey);
  }

  if (found.size !== ADMIN_PERMISSION_CAPABILITIES.length) throw new Error("Faltan capacidades en la respuesta");
  return parsed;
}
