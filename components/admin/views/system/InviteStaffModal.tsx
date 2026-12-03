import { useState } from "react";
import { Plus } from "lucide-react";

import { AdminModal, GhostButton, PrimaryButton } from "@/components/admin";
import { TextField } from "@/components/admin/ui/fields";

type Props = {
  busy: boolean;
  error: string;
  onClose: () => void;
  /** Devuelve `true` si la invitación se envió y el modal debe cerrarse. */
  onSubmit: (name: string, email: string) => Promise<boolean>;
};

export function InviteStaffModal({ busy, error, onClose, onSubmit }: Props): React.JSX.Element {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  return (
    <AdminModal title="Invitar personal" onClose={() => { if (!busy) onClose(); }}>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (await onSubmit(name, email)) onClose();
        }}
        className="space-y-3"
      >
        {error ? <p role="alert" className="rounded-lg bg-red-50 p-3 text-[13px] text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p> : null}
        <TextField label="Nombres y apellidos *" required minLength={2} maxLength={120} value={name} onChange={(event) => setName(event.target.value)} placeholder="Ej. Luis Paredes" />
        <TextField label="Correo *" required type="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="persona@alpared.pe" />
        <p className="rounded-lg bg-[#faf8f1] p-3 text-[12px] text-[#475467] dark:bg-muted dark:text-muted-foreground">
          Se enviará un enlace de un solo uso, válido por 48 horas, para activar la cuenta ADMIN y crear una contraseña.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <GhostButton disabled={busy} onClick={onClose}>Cancelar</GhostButton>
          <PrimaryButton type="submit" disabled={busy}><Plus size={14} /> {busy ? "Enviando…" : "Enviar invitación"}</PrimaryButton>
        </div>
      </form>
    </AdminModal>
  );
}
