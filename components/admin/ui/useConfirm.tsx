"use client";

import { useState } from "react";
import { AdminModal } from "./AdminModal";
import { GhostButton } from "./controls";

export function useConfirm() {
  const [pending, setPending] = useState<{ title: string; text: string; action: () => void } | null>(null);
  const dialog = pending ? (
    <AdminModal title={pending.title} onClose={() => setPending(null)}>
      <p className="text-[13.5px] text-[#475467]">{pending.text}</p>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <GhostButton onClick={() => setPending(null)}>Cancelar</GhostButton>
        <button
          type="button"
          onClick={() => {
            pending.action();
            setPending(null);
          }}
          className="rounded-lg bg-red-600 px-4 py-2.5 text-[13px] font-bold text-white hover:bg-red-700"
        >
          Confirmar
        </button>
      </div>
    </AdminModal>
  ) : null;
  return { confirm: setPending, dialog };
}
