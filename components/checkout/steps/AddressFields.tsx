"use client";

import Link from "next/link";
import { ChevronDown, MapPin } from "lucide-react";

import { listDistricts, listProvinces } from "@/lib/geo/ubigeo";
import { PERU_DEPARTMENTS } from "@/lib/site/types";
import type { AccountAddress } from "@/lib/store/account-store";
import { cn } from "@/lib/utils";
import { inputClass } from "../checkout-ui";
import type { CheckoutForm, ShippingFields } from "../useCheckoutForm";

const CHEVRON = "pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#66736a] dark:text-[#a4b0a7]";

function SelectField({ label, value, options, autoComplete, onChange }: {
  label: string;
  value: string;
  options: readonly string[];
  autoComplete: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block text-[12.5px] font-bold">
      {label} *
      <span className="relative mt-1.5 block font-normal">
        <select value={value} onChange={(event) => onChange(event.target.value)} autoComplete={autoComplete} className={cn(inputClass, "appearance-none pr-9")}>
          <option value="" disabled>Selecciona</option>
          {options.map((item) => <option key={item}>{item}</option>)}
        </select>
        <ChevronDown size={14} className={CHEVRON} />
      </span>
    </label>
  );
}

/** Dirección escrita a mano (sin cuenta de cliente). */
export function ManualAddressFields({ form }: { form: CheckoutForm }) {
  const { shipping } = form;
  const set = (key: keyof ShippingFields) => (value: string) => form.setShippingField(key, value);
  return (
    <>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <SelectField label="Departamento" value={shipping.department} options={PERU_DEPARTMENTS} autoComplete="address-level1" onChange={set("department")} />
        <SelectField label="Provincia" value={shipping.province} options={listProvinces(shipping.department)} autoComplete="address-level2" onChange={set("province")} />
        <SelectField label="Distrito" value={shipping.district} options={listDistricts(shipping.department, shipping.province)} autoComplete="address-level3" onChange={set("district")} />
      </div>
      <label className="mt-3 block text-[12.5px] font-bold">
        Dirección y referencia *
        <textarea
          name="address"
          rows={2}
          value={shipping.address}
          onChange={(event) => form.setShippingField("address", event.target.value)}
          placeholder="Ej. Av. Principal 123, frente a la plaza"
          autoComplete="street-address"
          className={cn(inputClass, "mt-1.5 resize-none font-normal")}
        />
      </label>
    </>
  );
}

/** Dirección elegida entre las guardadas en Mi cuenta. */
export function SavedAddressPicker({ form, selected }: { form: CheckoutForm; selected: AccountAddress }) {
  const { addresses } = form;
  return (
    <div className="mt-4 space-y-3">
      {addresses.length > 1 ? (
        <label className="block text-[12.5px] font-bold">
          Enviar a
          <span className="relative mt-1.5 block font-normal">
            <select
              value={selected.id}
              onChange={(event) => {
                const next = addresses.find((address) => address.id === event.target.value);
                if (next) form.applySavedAddress(next);
              }}
              className={cn(inputClass, "appearance-none pr-9")}
            >
              {addresses.map((address) => (
                <option key={address.id} value={address.id}>
                  {address.label}{address.principal ? " · Principal" : ""} — {address.district}, {address.department}
                </option>
              ))}
            </select>
            <ChevronDown size={14} className={CHEVRON} />
          </span>
        </label>
      ) : null}
      <article className="rounded-xl border border-primary/30 bg-[#f6faf7] p-4 dark:border-[#355642] dark:bg-[#15251b]">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e8f0ea] text-primary dark:bg-[#1b3427] dark:text-[#78c895]">
            <MapPin size={16} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 text-[13.5px] font-bold text-[#17251c] dark:text-[#e8efe9]">
              {selected.label}
              {selected.principal ? (
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10.5px] text-primary dark:text-[#78c895]">Principal</span>
              ) : null}
            </p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[#344054] dark:text-[#d3ddd5]">{selected.address}</p>
            <p className="mt-1 text-[12px] text-[#66736a] dark:text-[#a4b0a7]">
              {selected.district}, {selected.province}, {selected.department}
            </p>
          </div>
        </div>
        <Link href="/mi-cuenta/direcciones" className="mt-3 inline-flex text-[12px] font-bold text-primary hover:underline dark:text-[#78c895]">
          Administrar mis direcciones
        </Link>
      </article>
    </div>
  );
}
