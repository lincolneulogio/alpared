import { useCallback, useEffect, useState } from "react";

import { api, readApiError } from "@/lib/http";
import type { AssignableRole, StaffInvitation, StaffResponse, StaffUser } from "./staffTypes";

/** Carga de personal e invitaciones + mutaciones (GET/PATCH/POST/DELETE admin/staff). */
export function useStaff() {
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [invitations, setInvitations] = useState<StaffInvitation[]>([]);
  const [loading, setLoading] = useState(true);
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

  /** Ejecuta una mutación marcando `busyKey`; recarga al terminar bien. Devuelve si tuvo éxito. */
  async function mutate(busyKey: string, request: () => Promise<unknown>, fallback: string): Promise<boolean> {
    setBusy(busyKey);
    setError("");
    try {
      await request();
      await load();
      return true;
    } catch (cause) {
      setError(await readApiError(cause, fallback));
      return false;
    } finally {
      setBusy("");
    }
  }

  const updateUser = (id: string, patch: { role?: AssignableRole; isActive?: boolean }) =>
    mutate(id, () => api.patch("admin/staff", { json: { id, ...patch } }), "No se pudo guardar el cambio.");

  const sendInvitation = (name: string, email: string) =>
    mutate("invite", () => api.post("admin/staff", { json: { name: name.trim(), email: email.trim() } }), "No se pudo enviar la invitación.");

  const cancelInvitation = (invitation: StaffInvitation) =>
    mutate(invitation.id, () => api.delete("admin/staff", { json: { id: invitation.id } }), "No se pudo cancelar la invitación.");

  return { users, invitations, loading, busy, error, setError, updateUser, sendInvitation, cancelInvitation };
}
