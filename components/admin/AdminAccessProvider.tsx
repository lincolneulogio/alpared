"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

import {
  canAccess,
  hasModuleAccess,
  type AdminAccess,
  type AdminPermissionModule,
  type AdminPermissionKey,
  type AdminPermissionMap,
  type AdminRole,
} from "@/lib/admin-permissions";
import { DEFAULT_STAFF_PERMISSION_ACCESS as DEFAULT_PERMISSION_SNAPSHOT } from "@/lib/admin-permissions";

export interface AdminAccessSnapshot {
  role: AdminRole;
  permissions: AdminPermissionMap;
}

interface AdminAccessValue extends AdminAccessSnapshot {
  can: (access: AdminAccess) => boolean;
}

const AdminAccessContext = createContext<AdminAccessValue | null>(null);
const REFRESH_INTERVAL_MS = 30_000;

function parsePermissionMap(value: unknown): AdminPermissionMap {
  if (!Array.isArray(value)) throw new Error("Permisos inválidos");
  const permissions: Record<string, boolean> = {};
  for (const entry of value) {
    if (typeof entry !== "object" || entry === null || !("permission" in entry) || !("enabled" in entry)) continue;
    if (typeof entry.permission === "string" && typeof entry.enabled === "boolean") permissions[entry.permission] = entry.enabled;
  }
  const expected = Object.keys(DEFAULT_PERMISSION_SNAPSHOT);
  if (expected.some((permission) => typeof permissions[permission] !== "boolean")) throw new Error("Faltan permisos en la respuesta");
  return permissions as AdminPermissionMap;
}

/** Mantiene vigentes los permisos de ADMIN (SUPERADMIN puede cambiarlos en cualquier momento). */
function useLivePermissions(initial: AdminAccessSnapshot): AdminPermissionMap {
  const [permissions, setPermissions] = useState(initial.permissions);

  useEffect(() => {
    if (initial.role !== "ADMIN") return;
    let active = true;
    const refresh = async () => {
      if (document.hidden) return;
      try {
        const response = await fetch("/api/admin/permissions", { cache: "no-store" });
        const result: unknown = await response.json();
        if (!response.ok || typeof result !== "object" || result === null || !("permissions" in result)) {
          throw new Error("No se pudieron verificar los permisos");
        }
        const next = parsePermissionMap(result.permissions);
        if (active) setPermissions(next);
      } catch {
        // Ante un fallo se revocan los accesos: deny by default.
        if (active) setPermissions({});
      }
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    const interval = window.setInterval(refresh, REFRESH_INTERVAL_MS);
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
      window.clearInterval(interval);
    };
  }, [initial.role]);

  return permissions;
}

export function AdminAccessProvider({ initial, children }: { initial: AdminAccessSnapshot; children: React.ReactNode }) {
  const permissions = useLivePermissions(initial);
  const value = useMemo<AdminAccessValue>(() => ({
    role: initial.role,
    permissions,
    can: (access) => canAccess(initial.role, permissions, access),
  }), [initial.role, permissions]);
  return <AdminAccessContext.Provider value={value}>{children}</AdminAccessContext.Provider>;
}

export function useAdminAccess(): AdminAccessValue {
  const value = useContext(AdminAccessContext);
  if (!value) throw new Error("useAdminAccess debe usarse dentro de AdminAccessProvider");
  return value;
}

export function useAdminModuleAccess(module: AdminPermissionModule | readonly AdminPermissionModule[]): boolean {
  const { role, permissions } = useAdminAccess();
  return hasModuleAccess(role, permissions, module);
}

export function useAdminPermission(permission: AdminPermissionKey | readonly AdminPermissionKey[]): boolean {
  const { role, permissions } = useAdminAccess();
  const required = typeof permission === "string" ? [permission] : permission;
  return role === "SUPERADMIN" || (role === "ADMIN" && required.some((key) => permissions[key] === true));
}
