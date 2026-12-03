import type { FormEvent } from "react";
import { PrimaryButton, adminInput } from "@/components/admin";
import type { VariantDraft } from "./variants";

type VariantFormProps = {
  draft: VariantDraft;
  busy: boolean;
  onChange: (draft: VariantDraft) => void;
  onSubmit: (event: FormEvent) => void;
};

export function VariantForm({ draft, busy, onChange, onSubmit }: VariantFormProps) {
  const field = "mt-1.5 font-normal";
  return (
    <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      <label className="block text-[12.5px] font-bold">Código
        <input required maxLength={64} value={draft.sku} onChange={(event) => onChange({ ...draft, sku: event.target.value })} className={`${adminInput} ${field}`} />
      </label>
      <label className="block text-[12.5px] font-bold">Nombre
        <input required maxLength={120} value={draft.name} onChange={(event) => onChange({ ...draft, name: event.target.value })} className={`${adminInput} ${field}`} />
      </label>
      <label className="block text-[12.5px] font-bold">Precio (S/)
        <input required type="number" min="0.01" step="0.01" value={draft.price} onChange={(event) => onChange({ ...draft, price: event.target.value })} className={`${adminInput} ${field}`} />
      </label>
      <label className="block text-[12.5px] font-bold">Stock inicial
        <input required type="number" min={0} max={100_000} step={1} value={draft.stock} onChange={(event) => onChange({ ...draft, stock: event.target.value })} className={`${adminInput} ${field}`} />
      </label>
      <div className="flex items-end">
        <PrimaryButton type="submit" disabled={busy} className="w-full">{busy ? "Guardando…" : "Agregar variante"}</PrimaryButton>
      </div>
    </form>
  );
}
