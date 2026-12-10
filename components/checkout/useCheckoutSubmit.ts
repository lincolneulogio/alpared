"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { useCart, type PaymentMethod, type PlacedOrder } from "@/components/cart";
import { parseCartLineKey } from "@/lib/checkout/stock-policy";
import { env } from "@/lib/env";
import { api, readApiError } from "@/lib/http";
import { useSiteSnapshot } from "@/lib/site/use-site";
import type { CheckoutForm } from "./useCheckoutForm";

export interface PaymentOption {
  id: PaymentMethod;
  title: string;
  subtitle: string;
  badge?: string;
}

const PAYMENTS: readonly PaymentOption[] = [
  { id: "tarjeta", title: "Tarjeta", subtitle: "Culqi · Visa, Mastercard y Amex", badge: "Culqi" },
  { id: "yape", title: "Yape", subtitle: "Verificación manual", badge: "Yape" },
  { id: "transferencia", title: "Transferencia bancaria", subtitle: "BCP, Interbank y más · verificación manual" },
];

type CheckoutOrder = PlacedOrder & { amountCents: number };

/** Disponibilidad de Culqi en el servidor: null mientras se consulta. */
function useCulqiAvailability(): boolean | null {
  const [available, setAvailable] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    void api.get("payments/availability", { cache: "no-store" })
      .json<{ culqi: boolean }>()
      .then(({ culqi }) => {
        if (active) setAvailable(culqi);
      })
      .catch(() => {
        if (active) setAvailable(false);
      });
    return () => {
      active = false;
    };
  }, []);
  return available;
}

/** Método de pago, aceptación de términos y envío de la solicitud de pedido. */
export function useCheckoutSubmit(form: CheckoutForm) {
  const router = useRouter();
  const { settings } = useSiteSnapshot();
  const { lines, unavailableLines, productsLoading, productsLoaded, productsError, completeOrder } = useCart();
  const culqiAvailable = useCulqiAvailability();
  const [payment, setPayment] = useState<PaymentMethod>("tarjeta");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const culqiKey = env.NEXT_PUBLIC_CULQI_PUBLIC_KEY;
  const availablePayments = PAYMENTS.filter(({ id }) =>
    settings.paymentMethods[id] && (id !== "tarjeta" || (Boolean(culqiKey) && culqiAvailable === true)),
  );

  useEffect(() => {
    if (culqiAvailable === null) return;
    if (!availablePayments.some((method) => method.id === payment)) {
      setPayment(availablePayments[0]?.id ?? "yape");
    }
  }, [availablePayments, culqiAvailable, payment]);

  const cartReady = !productsLoading && productsLoaded && !productsError && unavailableLines.length === 0;
  const canSubmit = acceptedTerms && !processing && cartReady && availablePayments.length > 0
    && !form.checkoutBlocked && culqiAvailable !== null;

  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!cartReady || lines.length === 0) return;
    if (form.checkoutBlocked) {
      setSubmitError("Completa los datos requeridos desde Mi cuenta antes de continuar.");
      return;
    }
    if (payment === "tarjeta" && culqiAvailable !== true) {
      setSubmitError("Culqi no está disponible. Elige otro método de pago.");
      return;
    }
    if (!acceptedTerms) {
      setSubmitError("Acepta los términos y la privacidad para continuar.");
      return;
    }
    setProcessing(true);
    setSubmitError(null);
    try {
      const { buyer, shipping } = form;
      const order = await api.post("orders", {
        json: {
          lines: lines.map(({ id, qty }) => {
            const parsed = parseCartLineKey(id);
            return { productId: parsed.productId, variantId: parsed.variantId, qty };
          }),
          buyer: {
            name: buyer.name.trim(),
            email: buyer.email.trim(),
            phone: buyer.phone.trim(),
            dni: buyer.dni.trim(),
            documentKind: buyer.documentKind,
            ruc: buyer.ruc.trim(),
            businessName: buyer.businessName.trim(),
          },
          shipping: {
            department: shipping.department.trim(),
            province: shipping.province.trim(),
            district: shipping.district.trim(),
            address: shipping.address.trim(),
            method: "nacional",
          },
          payment,
          paymentReference: "",
          acceptedTerms: true,
        },
      }).json<CheckoutOrder>();

      completeOrder(order);
      router.push(`/checkout/confirmacion?id=${encodeURIComponent(order.id)}#${encodeURIComponent(order.accessToken)}`);
    } catch (error) {
      setSubmitError(await readApiError(error, "No pudimos registrar el pedido. Inténtalo de nuevo."));
    } finally {
      setProcessing(false);
    }
  };

  return {
    payment,
    setPayment,
    availablePayments,
    culqiAvailable,
    cardEnabledInSettings: settings.paymentMethods.tarjeta,
    acceptedTerms,
    setAcceptedTerms,
    processing,
    submitError,
    canSubmit,
    submit,
  };
}

export type CheckoutSubmit = ReturnType<typeof useCheckoutSubmit>;
