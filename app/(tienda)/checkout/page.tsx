"use client";

import { useEffect, useState } from "react";
import { AnimatePresence } from "motion/react";

import { NewsletterCTA } from "@/components/catalog/NewsletterCTA";
import { PageHero, TrustStrip, useCart } from "@/components/cart";
import { CheckoutStepper } from "@/components/checkout/CheckoutStepper";
import { CHECKOUT_CRUMBS, CheckoutShell, EmptyCheckout, ProcessingOverlay, VerifyingCart } from "@/components/checkout/CheckoutStatus";
import { CheckoutTrustAside } from "@/components/checkout/CheckoutTrustAside";
import { OrderSummary } from "@/components/checkout/OrderSummary";
import { BuyerStep } from "@/components/checkout/steps/BuyerStep";
import { PaymentStep } from "@/components/checkout/steps/PaymentStep";
import { ShippingStep } from "@/components/checkout/steps/ShippingStep";
import { useCheckoutForm } from "@/components/checkout/useCheckoutForm";
import { useCheckoutSubmit } from "@/components/checkout/useCheckoutSubmit";
import { useSiteSnapshot } from "@/lib/site/use-site";
import { useSession } from "@/components/cuenta/SessionContext";
import { isAdminRole } from "@/lib/admin-permissions";
import { StaffStoreNotice } from "@/components/cart/StaffStoreNotice";

export default function CheckoutPage() {
  const { isPending, role } = useSession();
  if (isPending || isAdminRole(role)) {
    return (
      <CheckoutShell>
        <main className="flex flex-1 items-center">
          <StaffStoreNotice checking={isPending} />
        </main>
      </CheckoutShell>
    );
  }

  return <CustomerCheckoutPage />;
}

function CustomerCheckoutPage() {
  const { settings } = useSiteSnapshot();
  const { rawLines, unavailableLines, productsLoading, productsLoaded, productsError, hasHydrated, refreshProducts } = useCart();
  const form = useCheckoutForm();
  const checkout = useCheckoutSubmit(form);
  const [currentStep, setCurrentStep] = useState(0);

  const productIdsKey = JSON.stringify(rawLines.map((line) => line.id).sort());
  useEffect(() => {
    void refreshProducts();
  }, [hasHydrated, productIdsKey, refreshProducts]);

  if (rawLines.length === 0) return <EmptyCheckout />;
  if (productsLoading || !productsLoaded || productsError || unavailableLines.length > 0) return <VerifyingCart />;

  return (
    <CheckoutShell overlay={checkout.processing ? <ProcessingOverlay /> : null}>
      <main className="flex-1">
        <PageHero
          slot="Checkout"
          crumbs={CHECKOUT_CRUMBS}
          title="Finaliza tu compra"
          subtitle="Envía tu solicitud. Confirmaremos la disponibilidad con el productor antes de pedirte el adelanto del 50 %."
        />
        <CheckoutStepper current={currentStep} onSelect={setCurrentStep} />

        <form noValidate onSubmit={checkout.submit} className="mx-auto grid w-full max-w-7xl gap-6 px-4 pb-10 sm:px-6 lg:grid-cols-[1fr_340px_250px]">
          <div className="min-w-0">
            <AnimatePresence mode="wait" initial={false}>
              {currentStep === 0 ? (
                <BuyerStep key="buyer" form={form} onNext={() => form.validateBuyerStep() && setCurrentStep(1)} />
              ) : currentStep === 1 ? (
                <ShippingStep key="shipping" form={form} onBack={() => setCurrentStep(0)} onNext={() => form.validateShippingStep() && setCurrentStep(2)} />
              ) : (
                <PaymentStep key="payment" checkout={checkout} onBack={() => setCurrentStep(1)} />
              )}
            </AnimatePresence>
          </div>
          <div className="space-y-5">
            <OrderSummary />
          </div>
          <CheckoutTrustAside whatsapp={settings.whatsapp} />
        </form>

        <TrustStrip />
        <NewsletterCTA />
      </main>
    </CheckoutShell>
  );
}
