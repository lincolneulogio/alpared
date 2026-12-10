"use client";

import { AdminCard } from "@/components/admin";
import { PermissionsMatrix } from "./system/PermissionsMatrix";
import { RoleInfoCards } from "./system/RoleInfoCards";
import { SaveStateButton } from "./system/SaveStateButton";
import { useStaffPermissions } from "./system/useStaffPermissions";
import { ADMIN_PERMISSION_CAPABILITIES, DEFAULT_STAFF_PERMISSION_ACCESS } from "@/lib/admin-permissions";

export function RolesView(): React.JSX.Element {
  const { permissions, isLoading, isSaving, saved, loadError, toggle, toggleMany, save, restoreDefaults, isDirty, pendingCount } = useStaffPermissions();
  const disabled = isLoading || isSaving || !!loadError;
  const enabledCount = ADMIN_PERMISSION_CAPABILITIES.filter(({ key }) => permissions[key]).length;
  const defaultCount = Object.values(DEFAULT_STAFF_PERMISSION_ACCESS).filter(Boolean).length;

  return (
    <div className="space-y-5">
      <RoleInfoCards />

      <AdminCard title="Permisos de ADMIN">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-3xl text-[12px] leading-relaxed text-[#66736a] dark:text-muted-foreground">
            Define qué áreas puede consultar y qué acciones puede realizar cada ADMIN. SUPERADMIN conserva control total; CUSTOMER no entra al panel. Los cambios se aplican también a las APIs.
          </p>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-[#f1f3f0] px-3 py-1.5 text-[11px] font-semibold text-[#475467] dark:bg-muted dark:text-muted-foreground">{enabledCount} de {ADMIN_PERMISSION_CAPABILITIES.length} habilitados · recomendados {defaultCount}</span>
            <button type="button" onClick={restoreDefaults} disabled={disabled} className="rounded-lg px-3 py-2 text-xs font-bold text-primary underline-offset-4 hover:underline disabled:opacity-50">Restaurar recomendados</button>
          </div>
        </div>
        {loadError ? <p role="alert" className="mb-3 text-sm text-red-600">{loadError}</p> : null}
        {isLoading ? <p role="status" className="mb-3 text-sm text-[#66736a]">Cargando permisos guardados…</p> : null}
        <div className="sticky top-[57px] z-30 -mx-5 mb-3 flex flex-wrap items-center justify-between gap-3 border-y border-[#e5e8e3] bg-white/95 px-5 py-2.5 backdrop-blur-md dark:border-border dark:bg-card/95 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8" role="region" aria-label="Guardar cambios de permisos">
          <p className="min-w-0 flex-1 text-xs text-muted-foreground" aria-live="polite">
            {isLoading ? "Cargando configuración…" : loadError ? "No se pudieron cargar los permisos." : isDirty ? `${pendingCount} ${pendingCount === 1 ? "cambio pendiente" : "cambios pendientes"} por guardar.` : saved ? "Permisos guardados y aplicados." : "Configuración guardada."}
          </p>
          <SaveStateButton type="button" onClick={() => void save()} disabled={disabled || !isDirty} saving={isSaving} saved={saved} label="Guardar permisos" className="min-h-11 px-4" />
        </div>
        <PermissionsMatrix permissions={permissions} disabled={disabled} onToggle={toggle} onToggleMany={toggleMany} />
      </AdminCard>
    </div>
  );
}
