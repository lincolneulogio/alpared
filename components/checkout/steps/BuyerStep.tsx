"use client";

import Link from "next/link";
import { ArrowRight, User } from "lucide-react";

import { cn } from "@/lib/utils";
import { SectionTitle, StepPanel, cardClass, inputClass, noticeClass, primaryButtonClass, readOnlyInputClass } from "../checkout-ui";
import type { BuyerFields, CheckoutForm, DocumentKind } from "../useCheckoutForm";

const DOCUMENT_KINDS: readonly { id: DocumentKind; label: string }[] = [
  { id: "boleta", label: "Boleta" },
  { id: "factura", label: "Factura" },
];

interface TextFieldProps {
  label: React.ReactNode;
  field: keyof Omit<BuyerFields, "documentKind">;
  form: CheckoutForm;
  placeholder: string;
  readOnly?: boolean;
  type?: string;
  autoComplete?: string;
  inputMode?: "numeric";
}

function TextField({ label, field, form, placeholder, readOnly = false, type, autoComplete, inputMode }: TextFieldProps) {
  return (
    <label className="block text-[12.5px] font-bold">
      {label}
      <input
        name={field}
        type={type}
        inputMode={inputMode}
        readOnly={readOnly}
        value={form.buyer[field]}
        onChange={(event) => form.setBuyerField(field, event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={cn(inputClass, "mt-1.5 font-normal", readOnly && readOnlyInputClass)}
      />
    </label>
  );
}

export function BuyerStep({ form, onNext }: { form: CheckoutForm; onNext: () => void }) {
  const { buyer, isAccountCustomer } = form;
  return (
    <StepPanel id="step-0-info">
      <section className={cardClass} aria-label="Información del comprador">
        <SectionTitle icon={User} step="1" title="Información del comprador" subtitle="Completa tus datos para procesar tu pedido." />
        {isAccountCustomer ? (
          <p className="mt-4 rounded-lg bg-[#eef7f0] px-3 py-2 text-[12px] text-[#1a4d32] dark:bg-[#1b3427] dark:text-[#c9e6d4]">
            Estos datos provienen de tu cuenta. Para cambiarlos, ve a{" "}
            <Link href="/mi-cuenta/perfil" className="font-bold underline">Mi perfil</Link>.
          </p>
        ) : (
          <p role="alert" className="mt-4 rounded-lg bg-amber-50 p-3 text-[12px] text-amber-900">
            Para solicitar un pedido, <Link href="/login" className="font-bold underline">inicia sesión</Link> o crea una cuenta de cliente.
          </p>
        )}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <TextField label="Nombres y apellidos *" field="name" form={form} readOnly={isAccountCustomer} placeholder="Tu nombre completo" autoComplete="name" />
          <TextField label="Correo electrónico *" field="email" type="email" form={form} readOnly={isAccountCustomer} placeholder="tu@email.com" autoComplete="email" />
          <label className="block text-[12.5px] font-bold">
            Teléfono *
            <span className="mt-1.5 flex gap-2 font-normal">
              <span className="rounded-lg border border-[#e5e8e3] bg-[#fafafa] px-3 py-2.5 text-[13px] text-[#66736a] dark:border-[#304036] dark:bg-muted dark:text-[#a4b0a7]">+51</span>
              <input
                name="phone"
                readOnly={isAccountCustomer}
                value={buyer.phone}
                onChange={(event) => form.setBuyerField("phone", event.target.value)}
                placeholder="987 654 321"
                autoComplete="tel-national"
                className={cn(inputClass, isAccountCustomer && readOnlyInputClass)}
              />
            </span>
          </label>
          <TextField
            label={<>DNI {buyer.documentKind === "boleta" ? <span className="font-normal text-[#929b94]">(opcional)</span> : null}</>}
            field="dni"
            inputMode="numeric"
            form={form}
            placeholder="12345678"
          />
          <fieldset className="block text-[12.5px] font-bold sm:col-span-2">
            <legend>Comprobante *</legend>
            <span className="mt-1.5 grid gap-2 font-normal sm:grid-cols-2">
              {DOCUMENT_KINDS.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={buyer.documentKind === id}
                  onClick={() => form.setBuyerField("documentKind", id)}
                  className={cn("rounded-lg border px-3 py-2 text-left text-[13px] transition-colors", buyer.documentKind === id ? "border-primary bg-primary/5 font-bold" : "border-[#e5e8e3] dark:border-[#304036]")}
                >
                  {label}
                </button>
              ))}
            </span>
          </fieldset>
          {buyer.documentKind === "factura" ? (
            <>
              <TextField label="RUC *" field="ruc" inputMode="numeric" form={form} placeholder="20123456789" />
              <TextField label="Razón social *" field="businessName" form={form} placeholder="Empresa SAC" />
            </>
          ) : null}
        </div>
        {form.profileIncomplete ? (
          <p role="alert" className={cn("mt-3", noticeClass)}>
            Completa los datos obligatorios en <Link href="/mi-cuenta/perfil" className="font-bold underline">Mi perfil</Link> para continuar.
          </p>
        ) : null}
      </section>

      <div className="flex justify-end pt-2">
        <button type="button" onClick={onNext} className={primaryButtonClass}>
          <span>Continuar al envío</span>
          <ArrowRight size={16} />
        </button>
      </div>
    </StepPanel>
  );
}
