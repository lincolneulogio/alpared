import type { FormEvent } from "react";
import { AdminCard, GhostButton, PrimaryButton } from "@/components/admin";
import { TextAreaField, TextField } from "@/components/admin/ui/fields";
import type { SupplierForm } from "./types";

type SupplierFormCardProps = {
  form: SupplierForm;
  editing: boolean;
  saving: boolean;
  onChange: (form: SupplierForm) => void;
  onSubmit: (event: FormEvent) => void;
  onCancel: () => void;
};

export function SupplierFormCard({ form, editing, saving, onChange, onSubmit, onCancel }: SupplierFormCardProps) {
  return (
    <AdminCard title={editing ? "Editar proveedor" : "Registrar proveedor"}>
      <p className="mb-4 text-[12.5px] text-muted-foreground">Registro interno. Los proveedores no necesitan una cuenta en la tienda.</p>
      <form noValidate onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
        <TextField label="Nombre o razón social" className="mt-0" value={form.name} minLength={2} maxLength={160} onChange={(e) => onChange({ ...form, name: e.target.value })} />
        <TextField label="Teléfono" className="mt-0" value={form.phone} maxLength={40} onChange={(e) => onChange({ ...form, phone: e.target.value })} />
        <TextField label="Correo" type="email" className="mt-0" value={form.email} maxLength={254} onChange={(e) => onChange({ ...form, email: e.target.value })} />
        <TextField label="Ubicación" hint="Incluye la región (p. ej. «Macusani, Puno»): la tienda muestra solo la región como procedencia, nunca el nombre del proveedor." className="mt-0" value={form.location} maxLength={300} onChange={(e) => onChange({ ...form, location: e.target.value })} />
        <TextAreaField label="Notas internas" labelClassName="sm:col-span-2" value={form.notes} maxLength={2000} onChange={(e) => onChange({ ...form, notes: e.target.value })} />
        <label className="flex items-center gap-2 text-[12.5px]">
          <input type="checkbox" checked={form.isActive} onChange={(e) => onChange({ ...form, isActive: e.target.checked })} />
          <span className="font-bold">Activo</span>
        </label>
        <div className="flex gap-2 sm:col-span-2">
          <PrimaryButton type="submit" disabled={saving} className="px-4 py-2 text-[12px]">
            {saving ? "Guardando…" : "Guardar"}
          </PrimaryButton>
          {editing ? (
            <GhostButton type="button" onClick={onCancel} className="px-3 py-2 text-[12px]">
              Cancelar
            </GhostButton>
          ) : null}
        </div>
      </form>
    </AdminCard>
  );
}
