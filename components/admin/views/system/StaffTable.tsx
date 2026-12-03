import { ChevronDown, Trash2 } from "lucide-react";

import { AdminSwitch } from "@/components/admin";
import { ROLE_META, type UserRole } from "@/components/cuenta/SessionContext";
import { StatusPill } from "./StatusPill";
import { TableHeadCell } from "./TableHeadCell";
import type { AssignableRole, StaffInvitation, StaffUser } from "./staffTypes";

const ROLE_ORDER: AssignableRole[] = ["CUSTOMER", "ADMIN"];

type Props = {
  users: StaffUser[];
  invitations: StaffInvitation[];
  busy: string;
  onUpdateUser: (id: string, patch: { role?: AssignableRole; isActive?: boolean }) => void;
  onCancelInvitation: (invitation: StaffInvitation) => void;
};

function Identity({ name, email }: { name: string; email: string }): React.JSX.Element {
  return (
    <td className="px-3 py-3">
      <span className="block font-bold">{name}</span>
      <span className="block text-[#66736a] dark:text-muted-foreground">{email}</span>
    </td>
  );
}

function RoleCell({ user, disabled, onChange }: { user: StaffUser; disabled: boolean; onChange: (role: AssignableRole) => void }): React.JSX.Element {
  if (user.role === "SUPERADMIN") return <td className="px-3 py-3"><span>{ROLE_META.SUPERADMIN.label}</span></td>;
  return (
    <td className="px-3 py-3">
      <span className="relative inline-block">
        <select
          value={user.role}
          onChange={(event) => onChange(event.target.value as Exclude<UserRole, "SUPERADMIN">)}
          aria-label={`Rol de ${user.name}`}
          disabled={disabled}
          className="appearance-none rounded-lg border border-[#e5e8e3] bg-[#fafafa] py-1.5 pr-8 pl-2.5 text-[12px] focus:border-primary focus:outline-none disabled:opacity-60 dark:border-border dark:bg-input dark:text-foreground dark:[color-scheme:dark]"
        >
          {ROLE_ORDER.map((role) => <option key={role} value={role}>{ROLE_META[role].label}</option>)}
        </select>
        <ChevronDown size={13} className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-[#66736a] dark:text-muted-foreground" />
      </span>
    </td>
  );
}

export function StaffTable({ users, invitations, busy, onUpdateUser, onCancelInvitation }: Props): React.JSX.Element {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] text-left text-[12.5px]">
        <thead>
          <tr className="text-[#66736a] dark:text-muted-foreground">
            <TableHeadCell>Usuario</TableHeadCell>
            <TableHeadCell>Rol</TableHeadCell>
            <TableHeadCell>Última actividad</TableHeadCell>
            <TableHeadCell>Estado</TableHeadCell>
            <TableHeadCell align="right">Acceso</TableHeadCell>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#eef0ec] dark:divide-border">
          {users.map((user) => (
            <tr key={user.id}>
              <Identity name={user.name} email={user.email} />
              <RoleCell user={user} disabled={busy === user.id} onChange={(role) => onUpdateUser(user.id, { role })} />
              <td className="whitespace-nowrap px-3 py-3 text-[#475467] dark:text-muted-foreground">{user.lastActivity}</td>
              <td className="px-3 py-3"><StatusPill active={user.active} activeLabel="Activo" inactiveLabel="Inactivo" /></td>
              <td className="px-3 py-3 text-right">
                <AdminSwitch checked={user.active} onChange={() => onUpdateUser(user.id, { isActive: !user.active })} label={`Acceso de ${user.name}`} disabled={user.role === "SUPERADMIN" || busy === user.id} />
              </td>
            </tr>
          ))}
          {invitations.map((invitation) => (
            <tr key={invitation.id}>
              <Identity name={invitation.name} email={invitation.email} />
              <td className="px-3 py-3">{ROLE_META.ADMIN.label}</td>
              <td className="whitespace-nowrap px-3 py-3 text-[#475467] dark:text-muted-foreground">Invitación pendiente · vence {new Date(invitation.expiresAt).toLocaleDateString("es-PE")}</td>
              <td className="px-3 py-3"><span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-200">Pendiente</span></td>
              <td className="px-3 py-3 text-right">
                <button type="button" onClick={() => onCancelInvitation(invitation)} disabled={busy === invitation.id} aria-label={`Cancelar invitación de ${invitation.email}`} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold text-red-700 hover:bg-red-50 disabled:opacity-50 dark:text-red-300 dark:hover:bg-red-950/30">
                  <Trash2 size={13} /> Cancelar
                </button>
              </td>
            </tr>
          ))}
          {!users.length && !invitations.length ? <tr><td colSpan={5} className="py-8 text-center text-[#66736a]">Aún no hay usuarios ni invitaciones.</td></tr> : null}
        </tbody>
      </table>
    </div>
  );
}
