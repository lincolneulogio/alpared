"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, MapPin, Truck } from "lucide-react";

import { cn } from "@/lib/utils";
import { SectionTitle, StepPanel, backButtonClass, cardClass, noticeClass, primaryButtonClass } from "../checkout-ui";
import type { CheckoutForm } from "../useCheckoutForm";
import { ManualAddressFields, SavedAddressPicker } from "./AddressFields";

function AccountAddress({ form }: { form: CheckoutForm }) {
  if (form.addressesLoading) {
    return (
      <p className="mt-4 rounded-xl bg-[#faf8f1] p-4 text-[12.5px] text-[#66736a] dark:bg-muted dark:text-[#a4b0a7]">
        Cargando tus direcciones…
      </p>
    );
  }
  if (form.selectedAddress) return <SavedAddressPicker form={form} selected={form.selectedAddress} />;
  return (
    <p role="alert" className={cn("mt-4", noticeClass)}>
      Agrega una dirección en{" "}
      <Link href="/mi-cuenta/direcciones" className="font-bold underline">Mis direcciones</Link> para continuar.
    </p>
  );
}

export function ShippingStep({ form, onBack, onNext }: { form: CheckoutForm; onBack: () => void; onNext: () => void }) {
  return (
    <StepPanel id="step-1-shipping">
      <section className={cardClass} aria-label="Dirección de envío">
        <SectionTitle icon={MapPin} step="2" title="Dirección de envío" subtitle="Indícanos dónde deseas recibir tu pedido." />
        {form.isAccountCustomer ? <AccountAddress form={form} /> : <ManualAddressFields form={form} />}
      </section>

      <section className={cardClass} aria-label="Método de envío">
        <SectionTitle icon={Truck} step="3" title="Entrega coordinada" subtitle="El flete está incluido en el precio; confirmaremos las condiciones de entrega." />
      </section>

      <div className="flex items-center justify-between pt-2">
        <button type="button" onClick={onBack} className={backButtonClass}>
          <ArrowLeft size={15} />
          <span>Volver a información</span>
        </button>
        <button type="button" onClick={onNext} className={primaryButtonClass}>
          <span>Continuar al pago</span>
          <ArrowRight size={16} />
        </button>
      </div>
    </StepPanel>
  );
}
