"use client";

import { useState } from "react";

type Props = {
  /** Motivo por el que no se puede revertir; null si se puede. */
  blockedReason: string | null;
  saving: boolean;
  /** Devuelve true si se guardó; el error lo muestra la tarjeta. */
  onRevert: (reason: string) => Promise<boolean>;
};

/** Corrige un saldo contra entrega registrado por error, con motivo obligatorio. */
export function RevertBalanceForm({ blockedReason, saving, onRevert }: Props) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const valid = reason.trim().length >= 5;

  if (!open) {
    return (
      <div className="mt-3 border-t border-[#eef0ec] pt-3 text-[12px] dark:border-border">
        <button type="button" disabled={Boolean(blockedReason)} onClick={() => setOpen(true)} className="rounded border border-red-200 px-3 py-1.5 font-bold text-red-700 disabled:opacity-50 dark:border-red-900/60 dark:text-red-300">
          Revertir saldo registrado
        </button>
        {blockedReason ? <p className="mt-1 text-[#66736a] dark:text-gray-300">{blockedReason}</p> : null}
      </div>
    );
  }

  return (
    <form noValidate className="mt-3 space-y-2 border-t border-[#eef0ec] pt-3 text-[12.5px] dark:border-border" onSubmit={(event) => {
      event.preventDefault();
      if (!valid) return;
      void onRevert(reason.trim()).then((saved) => {
        if (!saved) return;
        setOpen(false);
        setReason("");
      });
    }}>
      <p className="font-bold">Revertir saldo contra entrega</p>
      <p className="text-[#66736a] dark:text-gray-300">El saldo volverá a «Pendiente» y podrás registrarlo de nuevo. El motivo queda en la auditoría.</p>
      <label className="block font-semibold">Motivo
        <input maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Ej. Se registró en el pedido equivocado" aria-invalid={reason !== "" && !valid} className="mt-1 w-full rounded border p-2 font-normal dark:bg-input" />
      </label>
      <div className="flex gap-2">
        <button type="submit" disabled={saving || !valid} className="rounded bg-red-600 px-3 py-1.5 font-bold text-white disabled:opacity-50">{saving ? "Guardando…" : "Revertir saldo"}</button>
        <button type="button" disabled={saving} onClick={() => setOpen(false)} className="rounded border px-3 py-1.5 font-bold">Cancelar</button>
      </div>
    </form>
  );
}
