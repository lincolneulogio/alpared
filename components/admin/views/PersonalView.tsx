"use client";

import { useState } from "react";
import { Lock, MailPlus } from "lucide-react";

import { AdminCard, PrimaryButton, useConfirm } from "@/components/admin";
import { InviteStaffModal } from "./system/InviteStaffModal";
import { StaffTable } from "./system/StaffTable";
import { useStaff } from "./system/useStaff";

export function PersonalView(): React.JSX.Element {
  const { users, invitations, loading, busy, error, setError, updateUser, sendInvitation, cancelInvitation } = useStaff();
  const [invite, setInvite] = useState(false);
  const { confirm, dialog } = useConfirm();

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
          <StaffTable
            users={users}
            invitations={invitations}
            busy={busy}
            onUpdateUser={(id, patch) => void updateUser(id, patch)}
            onResetTwoFactor={(member) => confirm({
              title: "Restablecer verificación en dos pasos",
              text: `${member.name} perderá su app autenticadora y sus códigos de respaldo, se cerrarán sus sesiones y deberá configurar la verificación de nuevo al ingresar. Úsalo solo si confirmaste su identidad.`,
              action: () => void updateUser(member.id, { resetTwoFactor: true }),
            })}
            onCancelInvitation={(invitation) => void cancelInvitation(invitation)}
          />
        )}
      </AdminCard>

      {dialog}
      {invite ? (
        <InviteStaffModal busy={busy === "invite"} error={error} onClose={() => setInvite(false)} onSubmit={sendInvitation} />
      ) : null}
    </div>
  );
}
