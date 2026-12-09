"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

import { AdminCard, GhostButton, PrimaryButton, adminInput } from "@/components/admin/ui";
import type { WholesalePolicy } from "@/lib/checkout/wholesale";
import type { FinanceSettings } from "@/lib/finance/settings";
import { centsToInput, inputToCents, pen } from "./types";

type CostDraft = { id: string; label: string; amount: string };

interface Props {
  settings: FinanceSettings;
  wholesale: WholesalePolicy;
  saving: boolean;
  onSave: (payload: { finance: FinanceSettings; wholesale: WholesalePolicy }) => Promise<unknown>;
}

/** Costos fijos mensuales, flete por animal, tasa de IR y descuento mayorista. */
export function FinanceSettingsCard({ settings, wholesale, saving, onSave }: Props) {
  const [costs, setCosts] = useState<CostDraft[]>(() => settings.fixedCosts.map((cost) => ({ id: cost.id, label: cost.label, amount: centsToInput(cost.amountCents) })));
  const [logistics, setLogistics] = useState(centsToInput(settings.logisticsPerAnimalCents));
  const [taxRate, setTaxRate] = useState(String(settings.incomeTaxRate));
  const [minAnimals, setMinAnimals] = useState(String(wholesale.minAnimals));
  const [discount, setDiscount] = useState(centsToInput(wholesale.discountPerAnimalCents));
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const parsedCosts = costs.map((cost) => ({ id: cost.id, label: cost.label.trim(), amountCents: inputToCents(cost.amount) }));
  const total = parsedCosts.reduce((sum, cost) => sum + (cost.amountCents ?? 0), 0);
  const rate = Number(taxRate);
  const min = Number(minAnimals);
  const valid = parsedCosts.every((cost) => cost.label && cost.amountCents !== null)
    && inputToCents(logistics) !== null && inputToCents(discount) !== null
    && Number.isFinite(rate) && rate >= 0 && rate <= 100 && Number.isInteger(min) && min >= 0;

  const update = (id: string, patch: Partial<CostDraft>) =>
    setCosts((current) => current.map((cost) => cost.id === id ? { ...cost, ...patch } : cost));

  async function submit() {
    if (!valid) return;
    setMessage(null);
    try {
      await onSave({
        finance: {
          fixedCosts: parsedCosts.map((cost) => ({ id: cost.id, label: cost.label, amountCents: cost.amountCents ?? 0 })),
          logisticsPerAnimalCents: inputToCents(logistics) ?? 0,
          incomeTaxRate: rate,
        },
        wholesale: { minAnimals: min, discountPerAnimalCents: inputToCents(discount) ?? 0 },
      });
      setMessage({ ok: true, text: "Parámetros guardados." });
    } catch {
      setMessage({ ok: false, text: "No se pudieron guardar los parámetros." });
    }
  }

  return (
    <AdminCard title="Parámetros financieros">
      <p className="mb-2 text-[12.5px] font-bold">Costos fijos mensuales · total {pen(total)}</p>
      <ul className="space-y-2">
        {costs.map((cost) => (
          <li key={cost.id} className="grid grid-cols-[1fr_7.5rem_auto] items-center gap-2">
            <label><span className="sr-only">Concepto</span><input maxLength={120} value={cost.label} onChange={(event) => update(cost.id, { label: event.target.value })} className={adminInput} /></label>
            <label><span className="sr-only">Importe mensual (S/)</span><input inputMode="decimal" value={cost.amount} onChange={(event) => update(cost.id, { amount: event.target.value })} aria-invalid={inputToCents(cost.amount) === null} className={adminInput} /></label>
            <button type="button" aria-label={`Quitar ${cost.label}`} onClick={() => setCosts((current) => current.filter((item) => item.id !== cost.id))} className="rounded p-2 text-red-600 hover:bg-red-50"><Trash2 size={15} /></button>
          </li>
        ))}
      </ul>
      <GhostButton type="button" className="mt-2 px-3 py-1.5 text-[12px]" disabled={costs.length >= 30} onClick={() => setCosts((current) => [...current, { id: crypto.randomUUID(), label: "Nuevo costo", amount: "0.00" }])}>
        <Plus size={13} /> Añadir costo fijo
      </GhostButton>

      <div className="mt-4 grid gap-3 border-t border-[#eef0ec] pt-4 sm:grid-cols-2 dark:border-border">
        <label className="block text-[12px] font-bold">Flete y SENASA por animal (S/)
          <input inputMode="decimal" value={logistics} onChange={(event) => setLogistics(event.target.value)} className={`${adminInput} mt-1`} />
        </label>
        <label className="block text-[12px] font-bold">Impuesto a la Renta estimado (%)
          <input inputMode="decimal" value={taxRate} onChange={(event) => setTaxRate(event.target.value)} className={`${adminInput} mt-1`} />
        </label>
        <label className="block text-[12px] font-bold">Descuento mayorista desde (animales)
          <input inputMode="numeric" value={minAnimals} onChange={(event) => setMinAnimals(event.target.value)} className={`${adminInput} mt-1`} />
        </label>
        <label className="block text-[12px] font-bold">Descuento por animal (S/)
          <input inputMode="decimal" value={discount} onChange={(event) => setDiscount(event.target.value)} className={`${adminInput} mt-1`} />
        </label>
      </div>
      <p className="mt-2 text-[11.5px] text-[#66736a] dark:text-gray-300">El descuento mayorista se aplica automáticamente en el checkout. Usa 0 animales para desactivarlo.</p>
      <div className="mt-3 flex items-center gap-3">
        <PrimaryButton type="button" disabled={!valid || saving} onClick={() => void submit()}>{saving ? "Guardando…" : "Guardar parámetros"}</PrimaryButton>
        {message ? <span role={message.ok ? "status" : "alert"} className={`text-[12px] ${message.ok ? "text-primary" : "text-red-700"}`}>{message.text}</span> : null}
      </div>
    </AdminCard>
  );
}
