import { useState } from "react";
import { AdminModal, GhostButton, PrimaryButton, adminInput } from "@/components/admin";

export type PaymentReasonKind = "rechazado" | "reembolso";

const COPY: Record<PaymentReasonKind, { title: string; label: string; placeholder: string; submit: string; fallback: string | null }> = {
  rechazado: {
    title: "Rechazar pago",
    label: "Motivo del rechazo *",
    placeholder: "Ej. El monto recibido no coincide con el pedido",
    submit: "Rechazar pago",
    fallback: "Pago no validado",
  },
  reembolso: {
    title: "Reembolsar pago",
    label: "Motivo del reembolso *",
    placeholder: "Ej. El producto llegó dañado y se devuelve el pago",
    submit: "Registrar reembolso",
    fallback: null,
  },
};

interface PaymentReasonModalProps {
  kind: PaymentReasonKind;
  busy: boolean;
  /** Aviso adicional (p. ej. pagos a productores ya hechos). */
  notice?: string;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}

/** Pide el motivo de un rechazo o reembolso; el reembolso no admite motivo vacío. */
export function PaymentReasonModal({ kind, busy, notice, onClose, onSubmit }: PaymentReasonModalProps) {
  const [reason, setReason] = useState("");
  const copy = COPY[kind];
  const missingReason = copy.fallback === null && !reason.trim();

  return (
    <AdminModal title={copy.title} onClose={onClose}>
      <form noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (missingReason) return;
          onSubmit(reason.trim() || copy.fallback || "");
        }}
        className="space-y-3"
      >
        {notice ? <p className="rounded bg-amber-50 p-2 text-[12px] text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">{notice}</p> : null}
        <label className="block text-[12.5px] font-bold">
          {copy.label}
          <textarea maxLength={500} rows={3} value={reason} onChange={(event) => setReason(event.target.value)} placeholder={copy.placeholder} className={`${adminInput} mt-1.5 resize-none`} />
        </label>
        {kind === "reembolso" ? <p className="text-[11.5px] text-[#66736a] dark:text-gray-300">El motivo queda registrado en el pedido y en Auditoría.</p> : null}
        <div className="grid grid-cols-2 gap-2">
          <GhostButton onClick={onClose}>Cancelar</GhostButton>
          <PrimaryButton type="submit" disabled={busy || missingReason} className={kind === "rechazado" ? "bg-red-600 hover:bg-red-700" : undefined}>{copy.submit}</PrimaryButton>
        </div>
      </form>
    </AdminModal>
  );
}
