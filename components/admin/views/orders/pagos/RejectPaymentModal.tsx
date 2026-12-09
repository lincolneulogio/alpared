import { useState } from "react";
import { AdminModal, GhostButton, PrimaryButton, adminInput } from "@/components/admin";

interface RejectPaymentModalProps {
  busy: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}

export function RejectPaymentModal({ busy, onClose, onSubmit }: RejectPaymentModalProps) {
  const [reason, setReason] = useState("");

  return (
    <AdminModal title="Rechazar pago" onClose={onClose}>
      <form noValidate
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(reason.trim() || "Pago no validado");
        }}
        className="space-y-3"
      >
        <label className="block text-[12.5px] font-bold">
          Motivo del rechazo *
          <textarea maxLength={500} rows={3} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Ej. El monto recibido no coincide con el pedido" className={`${adminInput} mt-1.5 resize-none`} />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <GhostButton onClick={onClose}>Cancelar</GhostButton>
          <PrimaryButton type="submit" disabled={busy} className="bg-red-600 hover:bg-red-700">Rechazar pago</PrimaryButton>
        </div>
      </form>
    </AdminModal>
  );
}
