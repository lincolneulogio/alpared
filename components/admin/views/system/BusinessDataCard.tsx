import { AdminCard } from "@/components/admin";
import { TextField } from "@/components/admin/ui/fields";
import type { SettingsCardProps } from "./settingsCardTypes";

export function BusinessDataCard({ form, set }: Pick<SettingsCardProps, "form" | "set">): React.JSX.Element {
  return (
    <AdminCard title="Datos comerciales">
      <div className="space-y-3">
        <TextField label="Nombre comercial" value={form.storeName} onChange={(e) => set("storeName", e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <TextField label="Correo empresarial" value={form.email} onChange={(e) => set("email", e.target.value)} />
          <TextField label="Teléfono / WhatsApp" value={form.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} />
        </div>
        <TextField label="RUC emisor" value={form.ruc} onChange={(e) => set("ruc", e.target.value)} maxLength={11} />
        <TextField label="Razón social" value={form.legalName} onChange={(e) => set("legalName", e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <TextField label="Serie boleta" value={form.boletaSeries} onChange={(e) => set("boletaSeries", e.target.value.toUpperCase())} />
          <TextField label="Serie factura" value={form.facturaSeries} onChange={(e) => set("facturaSeries", e.target.value.toUpperCase())} />
        </div>
        <TextField label="Dirección" value={form.address} onChange={(e) => set("address", e.target.value)} />
        <TextField label="Moneda" value="PEN (S/)" disabled className="opacity-60" />
        <p className="text-[12px] text-[#66736a] dark:text-gray-300">El flete está incluido en el precio de cada artículo: el checkout no cobra envío.</p>
      </div>
    </AdminCard>
  );
}
