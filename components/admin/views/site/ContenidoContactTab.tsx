import { AdminCard, adminInput } from "@/components/admin";
import { TextField } from "@/components/admin/ui/fields";
import type { useContentForm } from "./useContentForm";

type Form = ReturnType<typeof useContentForm>;

export function ContenidoContactTab({ state }: { state: Form }): React.JSX.Element {
  const { form, set } = state;
  return (
    <AdminCard title="Datos de contacto y redes">
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Correo empresarial" value={form.contactEmail} onChange={(e) => set("contactEmail", e.target.value)} />
        <TextField label="Teléfono" value={form.contactPhone} onChange={(e) => set("contactPhone", e.target.value)} />
        <TextField labelClassName="sm:col-span-2" label="Horario de atención" value={form.contactHours} onChange={(e) => set("contactHours", e.target.value)} />
        {(["facebook", "instagram", "tiktok"] as const).map((k) => (
          <label key={k} className="block text-[12.5px] font-bold capitalize sm:col-span-2 sm:grid sm:grid-cols-[120px_1fr] sm:items-center sm:gap-3">
            {k}
            <input value={form[k]} onChange={(e) => set(k, e.target.value)} className={adminInput} />
          </label>
        ))}
      </div>
    </AdminCard>
  );
}
