"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronDown, Lock, MailPlus, Plus, Trash2 } from "lucide-react";
import {
  AdminCard,
  AdminModal,
  AdminSwitch,
  GhostButton,
  PrimaryButton,
  adminInput,
  type AdminBase,
} from "@/components/admin";
import { ROLE_META, type UserRole } from "@/components/cuenta/SessionContext";
import { api, readApiError } from "@/lib/http";
import { cn } from "@/lib/utils";

const ROLE_ORDER: Exclude<UserRole, "SUPERADMIN">[] = ["CUSTOMER", "ADMIN"];
type StaffUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  lastActivity: string;
};
type StaffInvitation = {
  id: string;
  name: string;
  email: string;
  expiresAt: string;
};
type StaffResponse = { users: StaffUser[]; invitations: StaffInvitation[] };


export function PersonalView({ base }: { base: AdminBase }) {
  void base;

  const [users, setUsers] = useState<StaffUser[]>([]);
  const [invitations, setInvitations] = useState<StaffInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [invite, setInvite] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await api.get("admin/staff").json<StaffResponse>();
      setUsers(result.users);
      setInvitations(result.invitations);
      setError("");
    } catch (loadError) {
      setError(await readApiError(loadError, "No se pudo cargar el personal."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function updateUser(id: string, patch: { role?: Exclude<UserRole, "SUPERADMIN">; isActive?: boolean }) {
    setBusy(id);
    setError("");
    try {
      await api.patch("admin/staff", { json: { id, ...patch } });

      await load();
    } catch (updateError) {
      setError(await readApiError(updateError, "No se pudo guardar el cambio."));
    } finally {
      setBusy("");
    }
  }

  async function sendInvitation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("invite");
    setError("");
    try {
      await api.post("admin/staff", { json: { name: name.trim(), email: email.trim() } });

      setInvite(false);
      setName("");
      setEmail("");
      await load();
    } catch (inviteError) {
      setError(await readApiError(inviteError, "No se pudo enviar la invitación."));
    } finally {
      setBusy("");
    }
  }

  async function cancelInvitation(invitation: StaffInvitation) {
    setBusy(invitation.id);
    setError("");
    try {
      await api.delete("admin/staff", { json: { id: invitation.id } });

      await load();
    } catch (cancelError) {
      setError(await readApiError(cancelError, "No se pudo cancelar la invitación."));
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <PrimaryButton onClick={() => { setError(""); setInvite(true); }}>
          <MailPlus size={15} /> Invitar personal
        </PrimaryButton>
      </div>

      <AdminCard title={`Personal y usuarios (${users.length + invitations.length})`}>
        <p className="mb-4 flex items-center gap-2 rounded-lg bg-[#faf8f1] p-3 text-[12px] text-[#475467] dark:bg-muted dark:text-muted-foreground">
          <Lock size={14} className="shrink-0 text-primary" />
          Solo SUPERADMIN: asignar roles, activar o retirar accesos e invitar personal.
        </p>
        {error ? <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-[13px] text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p> : null}
        {loading ? <p className="py-8 text-center text-[13px] text-[#66736a]">Cargando personal…</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-[12.5px]">
              <thead>
                <tr className="text-[#66736a] dark:text-muted-foreground">
                  {["Usuario", "Rol", "Última actividad", "Estado", "Acceso"].map((heading, index) => (
                    <th key={heading} scope="col" className={cn("bg-[#faf8f1] px-3 py-2.5 font-semibold dark:bg-muted", index === 0 && "first:rounded-l-lg", index === 4 && "last:rounded-r-lg text-right")}>
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef0ec] dark:divide-border">
                {users.map((staffUser) => (
                  <tr key={staffUser.id}>
                    <td className="px-3 py-3">
                      <span className="block font-bold">{staffUser.name}</span>
                      <span className="block text-[#66736a] dark:text-muted-foreground">{staffUser.email}</span>
                    </td>
                    <td className="px-3 py-3">
                      {staffUser.role === "SUPERADMIN" ? (
                        <span>{ROLE_META.SUPERADMIN.label}</span>
                      ) : (
                        <span className="relative inline-block">
                          <select
                            value={staffUser.role}
                            onChange={(event) => void updateUser(staffUser.id, { role: event.target.value as Exclude<UserRole, "SUPERADMIN"> })}
                            aria-label={`Rol de ${staffUser.name}`}
                            disabled={busy === staffUser.id}
                            className="appearance-none rounded-lg border border-[#e5e8e3] bg-[#fafafa] py-1.5 pr-8 pl-2.5 text-[12px] focus:border-primary focus:outline-none disabled:opacity-60 dark:border-border dark:bg-input dark:text-foreground dark:[color-scheme:dark]"
                          >
                            {ROLE_ORDER.map((role) => <option key={role} value={role}>{ROLE_META[role].label}</option>)}
                          </select>
                          <ChevronDown size={13} className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-[#66736a] dark:text-muted-foreground" />
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-[#475467] dark:text-muted-foreground">{staffUser.lastActivity}</td>
                    <td className="px-3 py-3">
                      <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", staffUser.active ? "bg-[#1a7f4b]/10 text-[#1a7f4b] dark:bg-emerald-500/15 dark:text-[#78c895]" : "bg-zinc-100 text-zinc-500 dark:bg-zinc-500/15 dark:text-zinc-300")}>
                        {staffUser.active ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <AdminSwitch checked={staffUser.active} onChange={() => void updateUser(staffUser.id, { isActive: !staffUser.active })} label={`Acceso de ${staffUser.name}`} disabled={staffUser.role === "SUPERADMIN" || busy === staffUser.id} />
                    </td>
                  </tr>
                ))}
                {invitations.map((invitation) => (
                  <tr key={invitation.id}>
                    <td className="px-3 py-3">
                      <span className="block font-bold">{invitation.name}</span>
                      <span className="block text-[#66736a] dark:text-muted-foreground">{invitation.email}</span>
                    </td>
                    <td className="px-3 py-3">{ROLE_META.ADMIN.label}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-[#475467] dark:text-muted-foreground">Invitación pendiente · vence {new Date(invitation.expiresAt).toLocaleDateString("es-PE")}</td>
                    <td className="px-3 py-3"><span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-200">Pendiente</span></td>
                    <td className="px-3 py-3 text-right">
                      <button type="button" onClick={() => void cancelInvitation(invitation)} disabled={busy === invitation.id} aria-label={`Cancelar invitación de ${invitation.email}`} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold text-red-700 hover:bg-red-50 disabled:opacity-50 dark:text-red-300 dark:hover:bg-red-950/30">
                        <Trash2 size={13} /> Cancelar
                      </button>
                    </td>
                  </tr>
                ))}
                {!users.length && !invitations.length ? <tr><td colSpan={5} className="py-8 text-center text-[#66736a]">Aún no hay usuarios ni invitaciones.</td></tr> : null}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>

      {invite ? (
        <AdminModal title="Invitar personal" onClose={() => { if (busy !== "invite") setInvite(false); }}>
          <form onSubmit={sendInvitation} className="space-y-3">
            {error ? <p role="alert" className="rounded-lg bg-red-50 p-3 text-[13px] text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p> : null}
            <label className="block text-[12.5px] font-bold">
              Nombres y apellidos *
              <input required minLength={2} maxLength={120} value={name} onChange={(event) => setName(event.target.value)} placeholder="Ej. Luis Paredes" className={`${adminInput} mt-1.5 font-normal`} />
            </label>
            <label className="block text-[12.5px] font-bold">
              Correo *
              <input required type="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="persona@alpared.pe" className={`${adminInput} mt-1.5 font-normal`} />
            </label>
            <p className="rounded-lg bg-[#faf8f1] p-3 text-[12px] text-[#475467] dark:bg-muted dark:text-muted-foreground">
              Se enviará un enlace de un solo uso, válido por 48 horas, para activar la cuenta ADMIN y crear una contraseña.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <GhostButton disabled={busy === "invite"} onClick={() => setInvite(false)}>Cancelar</GhostButton>
              <PrimaryButton type="submit" disabled={busy === "invite"}><Plus size={14} /> {busy === "invite" ? "Enviando…" : "Enviar invitación"}</PrimaryButton>
            </div>
          </form>
        </AdminModal>
      ) : null}
    </div>
  );
}
