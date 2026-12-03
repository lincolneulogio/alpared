import { CreditCard } from "lucide-react";

import { AdminCard, AdminSwitch } from "@/components/admin";
import { TextAreaField, TextField } from "@/components/admin/ui/fields";
import type { SettingsCardProps } from "./settingsCardTypes";

const METHODS = [
  ["yape", "Yape"],
  ["transferencia", "Transferencia bancaria"],
  ["tarjeta", "Tarjeta con Culqi"],
] as const;

export function PaymentMethodsCard({ form, set, setForm }: SettingsCardProps): React.JSX.Element {
  return (
    <AdminCard title="Medios de pago">
      <p className="flex items-center gap-1.5 text-[12px] text-[#66736a] dark:text-gray-300">
        <CreditCard size={13} /> Solo SUPERADMIN modifica credenciales.
      </p>
      <div className="mt-3 space-y-3">
        {METHODS.map(([id, label]) => (
          <div key={id} className="flex items-center justify-between gap-3 rounded-lg bg-[#faf8f1] px-3 py-2.5 dark:bg-muted">
            <span className="text-[12.5px] font-bold">{label}</span>
            <AdminSwitch checked={form.paymentMethods[id]} onChange={() => setForm((current) => ({ ...current, paymentMethods: { ...current.paymentMethods, [id]: !current.paymentMethods[id] } }))} label={`Activar ${label}`} />
          </div>
        ))}
        <div className="grid grid-cols-2 gap-3">
          <TextField label="Número Yape" value={form.yapeNumber} onChange={(e) => set("yapeNumber", e.target.value)} />
          <TextField label="Titular de Yape" value={form.yapeHolder} onChange={(e) => set("yapeHolder", e.target.value)} />
        </div>
        <TextField label="Cuenta transferencia (BCP)" value={form.bcpAccount} onChange={(e) => set("bcpAccount", e.target.value)} />
        <TextAreaField label="Instrucciones de pago" value={form.paymentInstructions} onChange={(e) => set("paymentInstructions", e.target.value)} rows={2} className="resize-none" />
      </div>
    </AdminCard>
  );
}
