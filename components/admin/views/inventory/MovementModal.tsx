"use client";

import type { FormEvent } from "react";
import { AdminModal, GhostButton, PrimaryButton, adminInput } from "@/components/admin/ui";
import { cn } from "@/lib/utils";
import type { MovementForm, MoveType, StockLine } from "./inventory-model";

const MOVE_TYPES: MoveType[] = ["entrada", "salida", "ajuste"];

interface MovementModalProps {
  form: MovementForm;
  onFormChange: (form: MovementForm) => void;
  targets: StockLine[];
  saving: boolean;
  onSubmit: (event: FormEvent) => void;
  onClose: () => void;
}

export function MovementModal({ form, onFormChange, targets, saving, onSubmit, onClose }: MovementModalProps) {
  return (
    <AdminModal title="Registrar movimiento" onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-3">
        <label className="block text-[12.5px] font-bold">
          Artículo
          <select value={form.targetKey} onChange={(e) => onFormChange({ ...form, targetKey: e.target.value })} required className={`${adminInput} mt-1.5`}>
            {targets.map((line) => (
              <option key={line.key} value={line.key}>{line.detail ? `${line.name} · ${line.detail}` : line.name}</option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tipo de movimiento">
          {MOVE_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={form.type === t}
              onClick={() => onFormChange({ ...form, type: t })}
              className={cn("rounded-lg border px-3 py-2 text-[12.5px] font-bold capitalize", form.type === t ? "border-primary bg-primary/5 text-primary dark:border-[#78c895] dark:bg-[#78c895]/10 dark:text-[#78c895]" : "border-[#e5e8e3] dark:border-[#304036] dark:bg-[#17211a] dark:text-[#e8efe9]")}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-[12.5px] font-bold">
            Cantidad
            <input type="number" min={form.type === "ajuste" ? -100_000 : 1} max={100_000} step={1} value={form.qty} onChange={(e) => onFormChange({ ...form, qty: Number(e.target.value) })} className={`${adminInput} mt-1.5`} />
          </label>
          <label className="block text-[12.5px] font-bold">
            Motivo *
            <input required value={form.reason} onChange={(e) => onFormChange({ ...form, reason: e.target.value })} placeholder="Ej. Ingreso de lote" className={`${adminInput} mt-1.5`} />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <GhostButton onClick={onClose}>Cancelar</GhostButton>
          <PrimaryButton type="submit" disabled={!targets.length || saving}>Registrar</PrimaryButton>
        </div>
      </form>
    </AdminModal>
  );
}
