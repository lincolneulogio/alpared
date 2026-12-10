import { ChevronDown } from "lucide-react";

import { AdminSwitch } from "@/components/admin";
import { ADMIN_PERMISSION_CAPABILITIES, type AdminPermissionKey } from "@/lib/admin-permissions";
import { cn } from "@/lib/utils";
import type { StaffPermissionMap } from "./staffPermissions";

type Props = {
  permissions: StaffPermissionMap;
  disabled: boolean;
  onToggle: (key: AdminPermissionKey) => void;
};

export function PermissionsMatrix({ permissions, disabled, onToggle }: Props): React.JSX.Element {
  const groups = Array.from(new Set(ADMIN_PERMISSION_CAPABILITIES.map(({ group }) => group)));
  return <div className="space-y-2">
    <div className="hidden grid-cols-[minmax(220px,1fr)_130px_130px] items-center border-b border-[#e5e8e3] px-4 pb-2 text-[11px] font-bold text-[#66736a] sm:grid dark:border-border dark:text-muted-foreground">
      <span>Permiso</span><span className="text-center">SUPERADMIN</span><span className="text-center">ADMIN</span>
    </div>
    {groups.map((group, index) => {
      const rows = ADMIN_PERMISSION_CAPABILITIES.filter((item) => item.group === group);
      const enabled = rows.filter(({ key }) => permissions[key]).length;
      return <details key={group} open={index === 0} className="group/permission rounded-xl border border-[#e5e8e3] bg-white dark:border-border dark:bg-card">
        <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
          <ChevronDown size={16} className="shrink-0 text-[#66736a] transition-transform group-open/permission:rotate-180" aria-hidden />
          <span className="min-w-0 flex-1 text-[13px] font-bold">{group}</span>
          <span className={cn("rounded-full px-2.5 py-1 text-[10.5px] font-bold", enabled === rows.length ? "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200" : enabled === 0 ? "bg-[#f1f3f0] text-[#66736a] dark:bg-muted dark:text-muted-foreground" : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200")}>
            {enabled}/{rows.length} habilitados
          </span>
        </summary>
        <div className="overflow-x-auto border-t border-[#eef0ec] dark:border-border">
          <table className="w-full min-w-[600px] text-left">
            <thead className="sm:hidden"><tr className="text-[10px] font-bold text-[#66736a]"><th className="px-4 py-2">Permiso</th><th className="px-3 py-2 text-center">SUPERADMIN</th><th className="px-3 py-2 text-center">ADMIN</th></tr></thead>
            <tbody className="divide-y divide-[#f0f2ef] dark:divide-border">
              {rows.map(({ key, label, detail }) => <tr key={key}>
                <th scope="row" className="px-4 py-3 font-normal">
                  <span className="block text-[12px] font-semibold text-[#17251c] dark:text-foreground">{label}</span>
                  <span className="mt-0.5 block max-w-2xl text-[11px] leading-relaxed text-[#66736a] dark:text-muted-foreground">{detail}</span>
                </th>
                <td className="w-32 px-3 py-2 text-center"><span className="inline-flex justify-center" title="Acceso completo, siempre activo"><AdminSwitch checked onChange={() => {}} disabled label={`SUPERADMIN: ${label}`} /></span><span className="sr-only">Acceso completo</span></td>
                <td className="w-32 px-3 py-2 text-center"><span className="inline-flex justify-center" title={permissions[key] ? "Habilitado" : "Deshabilitado"}><AdminSwitch checked={permissions[key]} onChange={() => onToggle(key)} disabled={disabled} label={`${permissions[key] ? "Deshabilitar" : "Habilitar"} para ADMIN: ${label}`} /></span></td>
              </tr>)}
            </tbody>
          </table>
          <p className="border-t border-[#eef0ec] px-4 py-2 text-[10.5px] text-[#98a29b] dark:border-border">CUSTOMER: sin acceso al panel</p>
        </div>
      </details>;
    })}
  </div>;
}
