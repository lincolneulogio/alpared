"use client";

import { useState } from "react";
import {
  Check,
  ChevronDown,
  Home,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { AccountShell, useAccount } from "@/components/cuenta";
import type { AccountAddress } from "@/lib/store/account-store";
import { cn } from "@/lib/utils";
import { listDepartments, listDistricts, listProvinces } from "@/lib/geo/ubigeo";

const inputClass =
  "w-full rounded-lg border border-[#e5e8e3] bg-white py-2.5 pr-3 pl-9 text-[13px] focus:border-primary focus:outline-none dark:bg-card dark:border-[#304036]";

type AddressForm = Pick<AccountAddress, "label" | "address" | "district" | "province" | "department" | "principal">;

const EMPTY_FORM: AddressForm = {
  label: "Casa",
  address: "",
  district: "",
  province: "",
  department: "",
  principal: false,
};

const DEPARTMENTS = listDepartments();

function AddressCard({
  address,
  onEdit,
  onDelete,
  onPrincipal,
}: {
  address: AccountAddress;
  onEdit: () => void;
  onDelete: () => void;
  onPrincipal: () => void;
}) {
  return (
    <article
      className={cn(
        "rounded-xl border bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]",
        address.principal ? "border-primary" : "border-[#eef0ec] dark:border-[#304036]"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#eef3ec] dark:bg-[#1b3427]">
            <Home size={18} className="text-primary dark:text-[#78c895]" />
          </span>
          <span className="text-[14px] font-bold">
            {address.label}
            {address.principal ? (
              <span className="ml-2 rounded-full bg-[#1a7f4b]/10 px-2 py-0.5 align-middle text-[11px] font-bold text-[#1a7f4b] dark:text-[#78c895]">
                Dirección principal
              </span>
            ) : null}
          </span>
        </p>
      </div>
      <p className="mt-2 text-[12.5px] leading-relaxed text-[#475467] dark:text-[#a4b0a7]">{address.address}</p>
      <p className="mt-1 text-[12.5px] text-[#475467] dark:text-[#a4b0a7]">
        {address.district}, {address.province}, {address.department}
      </p>
      {!address.principal ? (
        <button type="button" onClick={onPrincipal} className="mt-2 text-[12px] font-bold text-primary hover:underline dark:text-[#78c895]">
          Establecer como principal
        </button>
      ) : null}
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-primary/30 py-2 text-[12.5px] font-bold text-primary hover:bg-primary hover:text-white dark:text-[#78c895]"
        >
          <Pencil size={13} />
          Editar
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-red-200 py-2 text-[12.5px] font-bold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
        >
          <Trash2 size={13} />
          Eliminar
        </button>
      </div>
    </article>
  );
}

function LocationSelect({
  label,
  value,
  options,
  disabled = false,
  onChange,
  className,
}: {
  label: string;
  value: string;
  options: string[];
  disabled?: boolean;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <label className={cn("block text-[12.5px] font-bold", className)}>
      {label} *
      <span className="relative mt-1.5 block font-normal">
        <select
          required
          disabled={disabled}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full appearance-none rounded-lg border border-[#e5e8e3] bg-white px-3 py-2.5 pr-9 text-[13px] focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:bg-[#f4f6f0] disabled:text-[#929b94] dark:border-[#304036] dark:bg-card dark:disabled:bg-muted dark:disabled:text-[#66736a]"
        >
          <option value="">Selecciona {label.toLowerCase()}</option>
          {options.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
        <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#66736a] dark:text-[#a4b0a7]" />
      </span>
    </label>
  );
}

export default function DireccionesPage() {
  const { addresses, saveAddress, removeAddress, setPrincipal } = useAccount();
  const [form, setForm] = useState<AddressForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const provinces = listProvinces(form.department);
  const districts = listDistricts(form.department, form.province);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    try {
      await saveAddress({
        ...form,
        label: form.label.trim() || "Casa",
        id: editingId ?? undefined,
      });
      setForm(EMPTY_FORM);
      setEditingId(null);
    } catch {
      setSaveError("No pudimos guardar la dirección. Revisa los datos e inténtalo de nuevo.");
    }
  };

  const startEdit = (a: AccountAddress) => {
    setEditingId(a.id);
    setForm({
      label: a.label,
      address: a.address,
      district: a.district,
      province: a.province,
      department: a.department,
      principal: a.principal,
    });
    document.getElementById("address-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const cancel = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setSaveError(null);
  };

  return (
    <AccountShell
      crumbs={[{ label: "Inicio", href: "/" }, { label: "Mi cuenta", href: "/mi-cuenta" }, { label: "Direcciones" }]}
      title="Mis direcciones"
      subtitle="Gestiona tus direcciones de entrega y mantén tus datos actualizados."
    >
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
        <section className="space-y-4" aria-label="Mis direcciones">
          <div className="flex items-center gap-3 rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#eef3ec] dark:bg-[#1b3427]">
              <MapPin size={20} className="text-primary dark:text-[#78c895]" />
            </span>
            <div>
              <h2 className="font-heading text-[17px] font-bold">Mis direcciones</h2>
              <p className="text-[12.5px] text-[#66736a] dark:text-[#a4b0a7]">Administra tus direcciones de entrega para realizar tus compras más rápido.</p>
            </div>
          </div>
          {addresses.map((a) => (
            <AddressCard
              key={a.id}
              address={a}
              onEdit={() => startEdit(a)}
              onDelete={() => {
                if (editingId === a.id) cancel();
                void removeAddress(a.id).catch(() => setSaveError("No pudimos eliminar la dirección."));
              }}
              onPrincipal={() => void setPrincipal(a.id).catch(() => setSaveError("No pudimos actualizar la dirección principal."))}
            />
          ))}
          {addresses.length === 0 ? (
            <p className="rounded-xl bg-white p-8 text-center text-[13px] text-[#66736a] shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:text-[#a4b0a7] dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]">
              No tienes direcciones guardadas. Agrega la primera con el formulario.
            </p>
          ) : null}
        </section>

        {/* Formulario */}
        <section id="address-form" className="scroll-mt-24 rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] lg:sticky lg:top-24 dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]" aria-label={editingId ? "Editar dirección" : "Agregar nueva dirección"}>
          <h2 className="flex items-center gap-2.5 font-heading text-[16px] font-bold">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#eef3ec] dark:bg-[#1b3427]">
              <Plus size={17} className="text-primary dark:text-[#78c895]" />
            </span>
            {editingId ? "Editar dirección" : "Agregar nueva dirección"}
          </h2>
          <p className="mt-1 text-[12px] text-[#66736a] dark:text-[#a4b0a7]">Completa la información para registrar una nueva dirección de entrega.</p>

          <form onSubmit={submit} className="mt-4 space-y-3.5">
            {saveError && <p role="alert" className="text-[12px] text-red-600 dark:text-red-400">{saveError}</p>}
            <label className="block text-[12.5px] font-bold">
              Nombre de la dirección *
              <span className="relative mt-1.5 block font-normal">
                <Home size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#929b94] dark:text-[#a4b0a7]" />
                <input required maxLength={80} value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="Ej. Casa, Trabajo" className={inputClass} />
              </span>
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <LocationSelect
                label="Departamento"
                value={form.department}
                options={DEPARTMENTS}
                onChange={(department) => setForm({ ...form, department, province: "", district: "" })}
                className="sm:col-span-2"
              />
              <LocationSelect
                label="Provincia"
                value={form.province}
                options={provinces}
                disabled={!form.department}
                onChange={(province) => setForm({ ...form, province, district: "" })}
              />
              <LocationSelect
                label="Distrito"
                value={form.district}
                options={districts}
                disabled={!form.province}
                onChange={(district) => setForm({ ...form, district })}
              />
            </div>
            <label className="block text-[12.5px] font-bold">
              Dirección y referencia *
              <span className="relative mt-1.5 block font-normal">
                <MapPin size={15} className="pointer-events-none absolute top-3 left-3 text-[#929b94] dark:text-[#a4b0a7]" />
                <textarea
                  required
                  rows={3}
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Ej. Av. Principal 123, frente a la plaza"
                  autoComplete="street-address"
                  className="w-full resize-none rounded-lg border border-[#e5e8e3] bg-white py-2.5 pr-3 pl-9 text-[13px] focus:border-primary focus:outline-none dark:bg-card dark:border-[#304036]"
                />
              </span>
            </label>
            <label className="flex cursor-pointer items-center gap-2.5 text-[12.5px] font-bold">
              <button
                type="button"
                role="checkbox"
                aria-checked={form.principal}
                aria-label="Establecer como dirección principal"
                onClick={() => setForm({ ...form, principal: !form.principal })}
                className={cn(
                  "flex h-5 w-5 items-center justify-center rounded border transition-colors",
                  form.principal ? "border-primary bg-primary text-white" : "border-[#c9cfcb] bg-white dark:bg-card"
                )}
              >
                {form.principal ? <Check size={13} strokeWidth={3} /> : null}
              </button>
              Establecer como dirección principal
            </label>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={cancel}
                className="rounded-lg border border-[#e5e8e3] py-2.5 text-[13px] font-bold text-[#475467] hover:border-[#c9cfcb] dark:text-[#a4b0a7] dark:border-[#304036]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex items-center justify-center gap-1.5 rounded-lg bg-primary py-2.5 text-[13px] font-bold text-white hover:bg-primary-hover"
              >
                <MapPin size={14} />
                {editingId ? "Guardar cambios" : "Guardar dirección"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </AccountShell>
  );
}
