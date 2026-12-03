import { AdminSwitch } from "@/components/admin";
import { ADMIN_PERMISSION_MODULES, type AdminPermissionModule } from "@/lib/admin-permissions";
import { TableHeadCell } from "./TableHeadCell";
import type { StaffPermissionMap } from "./staffPermissions";

type Props = {
  permissions: StaffPermissionMap;
  disabled: boolean;
  onToggle: (key: AdminPermissionModule) => void;
};

function SwitchCell({ title, children }: { title: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <td className="px-3 py-2.5 text-center">
      <span className="inline-flex justify-center" title={title}>{children}</span>
    </td>
  );
}

export function PermissionsMatrix({ permissions, disabled, onToggle }: Props): React.JSX.Element {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-[12.5px]">
        <thead>
          <tr className="text-[#66736a] dark:text-muted-foreground">
            <TableHeadCell>Módulo</TableHeadCell>
            <TableHeadCell align="center">SUPERADMIN</TableHeadCell>
            <TableHeadCell align="center">ADMIN</TableHeadCell>
            <TableHeadCell align="center">CUSTOMER</TableHeadCell>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#eef0ec] dark:divide-border">
          {ADMIN_PERMISSION_MODULES.map(({ key, label }) => (
            <tr key={key}>
              <td className="px-3 py-2.5 font-semibold">{label}</td>
              <SwitchCell title="Acceso completo">
                <AdminSwitch checked onChange={() => {}} disabled label={`Acceso completo de SUPERADMIN a ${label}`} />
              </SwitchCell>
              <SwitchCell title={permissions[key] ? "Acceso habilitado" : "Sin acceso"}>
                <AdminSwitch
                  checked={permissions[key]}
                  onChange={() => onToggle(key)}
                  disabled={disabled}
                  label={`${permissions[key] ? "Deshabilitar" : "Habilitar"} acceso de ADMIN a ${label}`}
                />
              </SwitchCell>
              <SwitchCell title="Sin acceso al panel">
                <AdminSwitch checked={false} onChange={() => {}} disabled label={`Sin acceso de CUSTOMER a ${label}`} />
              </SwitchCell>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
