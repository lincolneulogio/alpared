"use client";

import { AdminCard } from "@/components/admin";
import { PermissionsMatrix } from "./system/PermissionsMatrix";
import { RoleInfoCards } from "./system/RoleInfoCards";
import { SaveStateButton } from "./system/SaveStateButton";
import { useStaffPermissions } from "./system/useStaffPermissions";

export function RolesView(): React.JSX.Element {
  const { permissions, isLoading, isSaving, saved, loadError, toggle, save } = useStaffPermissions();
  const disabled = isLoading || isSaving || !!loadError;

  return (
    <div className="space-y-5">
      <RoleInfoCards />

      <AdminCard title="Acceso de ADMIN por módulo">
        <p className="mb-3 text-[12px] text-[#66736a] dark:text-muted-foreground">
          Los cambios se guardan en PostgreSQL y se comprueban en cada API. Pedidos, pagos, envíos y estadísticas comparten autorización porque utilizan los mismos datos de pedidos.
          El CMS se agrupa porque contenido, banners y FAQ comparten la misma configuración. Personal, configuración, auditoría y roles permanecen reservados a SUPERADMIN.
        </p>
        {loadError ? <p role="alert" className="mb-3 text-sm text-red-600">{loadError}</p> : null}
        {isLoading ? <p role="status" className="mb-3 text-sm text-[#66736a]">Cargando permisos guardados…</p> : null}
        <PermissionsMatrix permissions={permissions} disabled={disabled} onToggle={toggle} />
        <SaveStateButton type="button" onClick={() => void save()} disabled={disabled} saving={isSaving} saved={saved} label="Guardar permisos" className="mt-4 px-5" />
      </AdminCard>
    </div>
  );
}
