import { AlertTriangle, Trash2 } from "lucide-react";
import { AdminModal, GhostButton } from "@/components/admin";
import type { CategoryRow } from "./types";

type CategoryDeleteModalProps = {
  category: CategoryRow;
  busy: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

export function CategoryDeleteModal({ category, busy, onClose, onConfirm }: CategoryDeleteModalProps) {
  return (
    <AdminModal title="Eliminar categoría" onClose={onClose}>
      <div className="flex gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400">
          <AlertTriangle size={18} aria-hidden />
        </span>
        <p className="text-[13.5px] leading-relaxed text-[#475467] dark:text-muted-foreground">
          ¿Eliminar la categoría{" "}
          <strong className="text-[#17251c] dark:text-foreground">{category.name}</strong>? Esta acción
          no se puede deshacer.
        </p>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <GhostButton disabled={busy} onClick={onClose}>
          Cancelar
        </GhostButton>
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-600 px-4 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/50 focus-visible:ring-offset-2 disabled:opacity-50 dark:bg-red-600 dark:hover:bg-red-500 dark:focus-visible:ring-offset-card"
        >
          <Trash2 size={14} aria-hidden />
          {busy ? "Eliminando…" : "Eliminar"}
        </button>
      </div>
    </AdminModal>
  );
}
