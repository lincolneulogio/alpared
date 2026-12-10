"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, Lock, Wallet } from "lucide-react";

import { cn } from "@/lib/utils";
import { SectionTitle, StepPanel, backButtonClass, cardClass } from "../checkout-ui";
import type { CheckoutSubmit } from "../useCheckoutSubmit";

function PaymentOptions({ checkout }: { checkout: CheckoutSubmit }) {
  const { availablePayments, payment, processing } = checkout;
  return (
    <>
      <div className="mt-4 space-y-2" role="radiogroup" aria-label="Método de pago">
        {availablePayments.map((method) => {
          const selected = payment === method.id;
          return (
            <button
              key={method.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={processing}
              onClick={() => checkout.setPayment(method.id)}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                selected ? "border-primary bg-primary/5 dark:bg-primary/10" : "border-[#e5e8e3] hover:border-primary dark:border-[#304036]",
              )}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f4f6f0] text-[11px] font-bold text-[#7c3aed] dark:bg-[#1b2b20]">
                {method.badge ?? method.title[0]}
              </span>
              <span className="flex-1">
                <span className="block text-[12.5px] font-bold text-[#17251c] dark:text-[#e8efe9]">{method.title}</span>
                <span className="block text-[11.5px] text-[#66736a] dark:text-[#a4b0a7]">{method.subtitle}</span>
              </span>
              <span className={cn("flex h-5 w-5 items-center justify-center rounded-full border", selected ? "border-primary bg-primary text-white" : "border-[#c9cfcb] dark:border-[#405448]")}>
                {selected ? <span aria-hidden className="h-2 w-2 rounded-full bg-white" /> : null}
              </span>
            </button>
          );
        })}
      </div>
      {availablePayments.length === 0 ? (
        <p role="alert" className="mt-2 text-[12px] text-red-700">No hay métodos de pago habilitados. Contáctanos para completar tu compra.</p>
      ) : null}
    </>
  );
}

export function PaymentStep({ checkout, onBack }: { checkout: CheckoutSubmit; onBack: () => void }) {
  return (
    <StepPanel id="step-2-payment">
      <section className={cardClass} aria-label="Método de pago">
        <SectionTitle icon={Wallet} step="4" title="Método de pago" subtitle="Elige tu forma de pago preferida para procesar el pedido." />
        <p className="mt-2 text-[12px] text-[#66736a] dark:text-[#a4b0a7]">
          No pagues todavía. Cuando confirmemos la disponibilidad pagarás el adelanto del 50 % con este método; el saldo se paga contra entrega.
        </p>
        {checkout.cardEnabledInSettings && checkout.culqiAvailable === false ? (
          <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[11.5px] text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
            Culqi no está disponible porque falta completar su configuración en el servidor.
          </p>
        ) : null}
        <PaymentOptions checkout={checkout} />
      </section>

      {checkout.submitError ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-[12.5px] text-red-700 dark:bg-red-950/40 dark:text-red-300">
          {checkout.submitError}
        </p>
      ) : null}

      <label className="flex items-start gap-2 text-[12.5px] text-[#475467] dark:text-[#a4b0a7]">
        <input type="checkbox" checked={checkout.acceptedTerms} onChange={(event) => checkout.setAcceptedTerms(event.target.checked)} className="mt-0.5 accent-primary" />
        <span>Acepto los <Link href="/terminos" className="font-semibold text-primary underline">términos</Link> y la <Link href="/privacidad" className="font-semibold text-primary underline">privacidad</Link>.</span>
      </label>

      <div className="flex items-center justify-between gap-3 pt-2">
        <button type="button" onClick={onBack} className={backButtonClass}>
          <ArrowLeft size={15} />
          <span>Volver al envío</span>
        </button>
        <button
          type="submit"
          disabled={!checkout.canSubmit}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3.5 text-[14px] font-bold text-white shadow-md transition-all hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Lock size={15} />
          {checkout.processing ? "Enviando solicitud..." : "Solicitar pedido"}
          <ArrowRight size={15} />
        </button>
      </div>
      <p className="text-center text-[11.5px] leading-relaxed text-[#66736a] dark:text-[#a4b0a7]">
        La solicitud no reserva animales. Después de confirmar disponibilidad pagarás el adelanto desde Mi cuenta.
      </p>
    </StepPanel>
  );
}
