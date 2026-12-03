import { useEffect, useState } from "react";

import { DEFAULT_STAFF_MODULE_ACCESS, ADMIN_PERMISSION_MODULES, type AdminPermissionModule } from "@/lib/admin-permissions";
import { adminGet, adminSend } from "@/lib/admin/client-request";
import { parseStaffPermissions, type StaffPermissionMap } from "./staffPermissions";
import { useSavedFlash } from "./useSavedFlash";
import { useToastAction } from "./useToastAction";

type PermissionsResponse = { staffPermissions: unknown };

/** Carga y guarda la matriz de permisos de ADMIN (GET/PUT /api/admin/permissions). */
export function useStaffPermissions() {
  const [permissions, setPermissions] = useState<StaffPermissionMap>(DEFAULT_STAFF_MODULE_ACCESS);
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

  const toggle = (key: AdminPermissionModule) => setPermissions((current) => ({ ...current, [key]: !current[key] }));

  const save = async () => {
    const ok = await run(async () => {
      const result = await adminSend<PermissionsResponse>("/api/admin/permissions", "PUT", "No se pudieron guardar los permisos", {
        permissions: ADMIN_PERMISSION_MODULES.map(({ key }) => ({ module: key, enabled: permissions[key] })),
      });
      setPermissions(parseStaffPermissions(result.staffPermissions));
    }, "Permisos guardados y aplicados", "No se pudieron guardar los permisos");
    if (ok) flash();
  };

  return { permissions, isLoading, isSaving, saved, loadError, toggle, save };
}
