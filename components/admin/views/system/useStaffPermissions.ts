import { useEffect, useState } from "react";

import { DEFAULT_STAFF_PERMISSION_ACCESS, ADMIN_PERMISSION_CAPABILITIES, type AdminPermissionKey } from "@/lib/admin-permissions";
import { adminGet, adminSend } from "@/lib/admin/client-request";
import { parseStaffPermissions, type StaffPermissionMap } from "./staffPermissions";
import { useSavedFlash } from "./useSavedFlash";
import { useToastAction } from "./useToastAction";

type PermissionsResponse = { staffPermissions: unknown };

/** Carga y guarda la matriz de permisos de ADMIN (GET/PUT /api/admin/permissions). */
export function useStaffPermissions() {
  const [permissions, setPermissions] = useState<StaffPermissionMap>(DEFAULT_STAFF_PERMISSION_ACCESS);
  const [savedPermissions, setSavedPermissions] = useState<StaffPermissionMap>(DEFAULT_STAFF_PERMISSION_ACCESS);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const { saved, flash } = useSavedFlash();
  const { busy: isSaving, run } = useToastAction();

  useEffect(() => {
    let active = true;
    void adminGet<PermissionsResponse>("/api/admin/permissions", "No se pudieron cargar los permisos")
      .then((result) => parseStaffPermissions(result.staffPermissions))
      .then((nextPermissions) => {
        if (!active) return;
        setPermissions(nextPermissions);
        setSavedPermissions(nextPermissions);
        setLoadError("");
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setLoadError(cause instanceof Error ? cause.message : "No se pudieron cargar los permisos");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const toggle = (key: AdminPermissionKey) => setPermissions((current) => ({ ...current, [key]: !current[key] }));
  const restoreDefaults = () => setPermissions({ ...DEFAULT_STAFF_PERMISSION_ACCESS });
  const pendingCount = ADMIN_PERMISSION_CAPABILITIES.filter(({ key }) => permissions[key] !== savedPermissions[key]).length;
  const isDirty = pendingCount > 0;

  const save = async () => {
    const ok = await run(async () => {
      const result = await adminSend<PermissionsResponse>("/api/admin/permissions", "PUT", "No se pudieron guardar los permisos", {
        permissions: ADMIN_PERMISSION_CAPABILITIES.map(({ key }) => ({ permission: key, enabled: permissions[key] })),
      });
      const nextPermissions = parseStaffPermissions(result.staffPermissions);
      setPermissions(nextPermissions);
      setSavedPermissions(nextPermissions);
    }, "Permisos guardados y aplicados", "No se pudieron guardar los permisos");
    if (ok) flash();
  };

  const toggleMany = (keys: readonly AdminPermissionKey[], enabled: boolean) => setPermissions((current) => {
    const next = { ...current };
    for (const key of keys) next[key] = enabled;
    return next;
  });

  return { permissions, isLoading, isSaving, saved, loadError, toggle, toggleMany, save, restoreDefaults, isDirty, pendingCount };
}
