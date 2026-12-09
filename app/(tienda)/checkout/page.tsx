"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  HeartHandshake,
  Leaf,
  Lock,
  MapPin,
  Package,
  ShieldCheck,
  ShoppingCart,
  Truck,
  User,
  Wallet,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { TopBar, Navbar, SiteFooter } from "@/components/home";
import { NewsletterCTA } from "@/components/catalog/NewsletterCTA";
import {
  PageHero,
  TrustStrip,
  WhatsappIcon,
  formatPEN,
  useCart,
  type PaymentMethod,
  type PlacedOrder,
  type ShippingInfo,
} from "@/components/cart";
import { api, readApiError } from "@/lib/http";
import { cn } from "@/lib/utils";
import { useSiteSnapshot } from "@/lib/site/use-site";
import { PERU_DEPARTMENTS } from "@/lib/site/types";
import { env } from "@/lib/env";
import { IGV_EXEMPT_LABEL } from "@/lib/checkout/tax";
import { totalAnimals, wholesaleDiscountCents } from "@/lib/checkout/wholesale";
import { splitInTwo } from "@/lib/orders/payment-plan";
import { parseCartLineKey } from "@/lib/checkout/stock-policy";
import { listDistricts, listProvinces } from "@/lib/geo/ubigeo";
import { useAccountAddresses, useAccountProfile, type AccountAddress } from "@/lib/store/account-store";
import { BrandLogo } from "@/components/brand/BrandLogo";

const STEPS = ["Información", "Envío", "Solicitud"];

const PAYMENTS: { id: PaymentMethod; title: string; subtitle: string; badge?: string }[] = [
  { id: "tarjeta", title: "Tarjeta", subtitle: "Culqi · Visa, Mastercard y Amex", badge: "Culqi" },
  { id: "yape", title: "Yape", subtitle: "Verificación manual", badge: "Yape" },
  { id: "transferencia", title: "Transferencia bancaria", subtitle: "BCP, Interbank y más · verificación manual" },
];

type CheckoutOrder = PlacedOrder & { amountCents: number };
type ProcessingStage = "idle" | "creating-order";

const inputClass =
  "w-full rounded-lg border border-[#e5e8e3] bg-[#fafafa] px-3 py-2.5 text-[13px] text-[#17251c] placeholder:text-[#929b94] focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none dark:bg-input dark:text-[#e8efe9] dark:border-[#304036] dark:placeholder:text-[#a4b0a7]";

function SectionTitle({ icon: Icon, step, title, subtitle }: { icon: typeof User; step: string; title: string; subtitle: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <Icon size={19} className="text-primary dark:text-[#78c895]" />
      <div>
        <h2 className="text-[14px] font-bold text-[#17251c] dark:text-[#e8efe9]">
          {step}. {title}
        </h2>
        <p className="text-[12px] text-[#66736a] dark:text-[#a4b0a7]">{subtitle}</p>
      </div>
    </div>
  );
}

function PaymentProcessingOverlay({ stage }: { stage: ProcessingStage }) {
  if (stage === "idle") return null;
  const content = { title: "Preparando tu solicitud", text: "Validamos precios y datos de entrega." };

  return (
    <div
      role="status"
      aria-live="assertive"
      aria-label={content.title}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#07110b]/75 p-4 backdrop-blur-[3px]"
    >
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-white p-7 text-center shadow-2xl dark:border-[#304036] dark:bg-card">
        <span className="mx-auto flex h-20 w-24 items-center justify-center rounded-2xl bg-[#eef3ec] dark:bg-[#1b3427]">
          <BrandLogo size={52} priority />
        </span>
        <span className="mx-auto mt-5 block h-8 w-8 animate-spin rounded-full border-[3px] border-[#d7e6dc] border-t-primary dark:border-[#304036] dark:border-t-[#78c895]" aria-hidden />
        <h2 className="mt-4 font-heading text-[18px] font-bold text-[#17251c] dark:text-[#e8efe9]">{content.title}</h2>
        <p className="mt-1.5 text-[13px] text-[#66736a] dark:text-[#a4b0a7]">{content.text}</p>
        <p className="mt-4 text-[11.5px] font-semibold text-primary dark:text-[#78c895]">
          Compra segura con AlpaRed
        </p>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  const router = useRouter();
  const { settings } = useSiteSnapshot();
  const { user: accountUser } = useAccountProfile();
  const { addresses, isLoading: addressesLoading } = useAccountAddresses();
  const {
    lines,
    rawLines,
    unavailableLines,
    subtotal,
    productsLoading,
    productsLoaded,
    productsError,
    hasHydrated,
    refreshProducts,
    completeOrder,
  } = useCart();
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const shippingMethod: ShippingInfo["method"] = "nacional";
  const [shippingDepartment, setShippingDepartment] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [payment, setPayment] = useState<PaymentMethod>("tarjeta");
  const [province, setProvince] = useState("");
  const [district, setDistrict] = useState("");
  const [documentKind, setDocumentKind] = useState<"boleta" | "factura">("boleta");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [processingStage, setProcessingStage] = useState<ProcessingStage>("idle");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [culqiAvailable, setCulqiAvailable] = useState<boolean | null>(null);
  const buyerTouched = useRef({ name: false, email: false, phone: false });
  const addressSelectionHandled = useRef(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [dni, setDni] = useState("");
  const [ruc, setRuc] = useState("");
  const [businessName, setBusinessName] = useState("");

  const validateStep0 = () => {
    if (!accountUser.id) {
      toast.error("Inicia sesión con una cuenta de cliente para continuar.");
      return false;
    }
    if (!buyerName.trim()) {
      toast.error("Por favor completa tus nombres y apellidos.");
      return false;
    }
    if (!buyerEmail.trim() || !buyerEmail.includes("@")) {
      toast.error("Por favor ingresa un correo electrónico válido.");
      return false;
    }
    if (!buyerPhone.trim()) {
      toast.error("Por favor ingresa tu número de teléfono.");
      return false;
    }
    if (documentKind === "factura") {
      if (!ruc.trim() || !/^\d{11}$/.test(ruc.trim())) {
        toast.error("Por favor ingresa un RUC válido de 11 dígitos.");
        return false;
      }
      if (!businessName.trim()) {
        toast.error("Por favor ingresa la razón social de la empresa.");
        return false;
      }
    }
    return true;
  };

  const validateStep1 = () => {
    if (shippingMethod === "nacional") {
      if (!shippingDepartment) {
        toast.error("Por favor selecciona tu departamento de entrega.");
        return false;
      }
      if (!shippingAddress.trim()) {
        toast.error("Por favor ingresa la dirección de entrega.");
        return false;
      }
    }
    return true;
  };

  const shippingCost = 0;
  const culqiKey = env.NEXT_PUBLIC_CULQI_PUBLIC_KEY;
  const availablePayments = PAYMENTS.filter(({ id }) =>
    settings.paymentMethods[id] && (id !== "tarjeta" || (Boolean(culqiKey) && culqiAvailable === true)),
  );
  const productIdsKey = JSON.stringify(rawLines.map((line) => line.id).sort());
  const animals = totalAnimals(lines.map(({ qty }) => ({ qty })));
  const subtotalCents = Math.round(subtotal * 100);
  const wholesaleCents = wholesaleDiscountCents(animals, subtotalCents, settings.wholesale);
  const estimatedTotalCents = subtotalCents - wholesaleCents + Math.round(shippingCost * 100);
  const paymentSplit = splitInTwo(Math.max(0, estimatedTotalCents));
  const animalsToWholesale = settings.wholesale.minAnimals > 0 && settings.wholesale.discountPerAnimalCents > 0
    ? Math.max(0, settings.wholesale.minAnimals - animals)
    : 0;
  const provinces = listProvinces(shippingDepartment);
  const districts = listDistricts(shippingDepartment, province);
  const isAccountCustomer = Boolean(accountUser.id);
  const selectedAccountAddress = addresses.find((address) => address.id === selectedAddressId)
    ?? addresses.find((address) => address.principal)
    ?? addresses[0];
  const accountProfileIncomplete = isAccountCustomer && (
    !buyerName.trim() || !buyerEmail.trim() || !buyerPhone.trim()
  );
  const accountAddressIncomplete = isAccountCustomer
    && !addressesLoading
    && (addresses.length === 0 || !selectedAccountAddress);
  const accountCheckoutBlocked = !isAccountCustomer || accountProfileIncomplete || accountAddressIncomplete || addressesLoading;

  useEffect(() => {
    void refreshProducts();
  }, [hasHydrated, productIdsKey, refreshProducts]);

  useEffect(() => {
    let active = true;
    void api.get("payments/availability", { cache: "no-store" })
      .json<{ culqi: boolean }>()
      .then(({ culqi }) => {
        if (active) setCulqiAvailable(culqi);
      })
      .catch(() => {
        if (active) setCulqiAvailable(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!accountUser.id) return;
    if (!buyerTouched.current.name) setBuyerName(accountUser.name);
    if (!buyerTouched.current.email) setBuyerEmail(accountUser.email);
    if (!buyerTouched.current.phone) setBuyerPhone((accountUser.phoneNumber ?? "").replace(/^\+?51\s*/, ""));
  }, [accountUser]);

  const applySavedAddress = useCallback((address: AccountAddress) => {
    setSelectedAddressId(address.id);
    setShippingDepartment(address.department);
    setProvince(address.province);
    setDistrict(address.district);
    setShippingAddress(address.address);
    addressSelectionHandled.current = true;
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("departamento");
    if (!requested || !PERU_DEPARTMENTS.includes(requested as (typeof PERU_DEPARTMENTS)[number])) return;
    const department = requested as (typeof PERU_DEPARTMENTS)[number];
    const requestedProvince = params.get("provincia") ?? "";
    const requestedDistrict = params.get("distrito") ?? "";
    const provinceNames = listProvinces(department);
    const nextProvince = provinceNames.includes(requestedProvince) ? requestedProvince : "";
    const nextDistrict = nextProvince && listDistricts(department, nextProvince).includes(requestedDistrict) ? requestedDistrict : "";
    setShippingDepartment(department);
    setProvince(nextProvince);
    setDistrict(nextDistrict);
    addressSelectionHandled.current = true;
  }, []);

  useEffect(() => {
    if (addressesLoading || addresses.length === 0) return;
    if (!accountUser.id && addressSelectionHandled.current) return;
    if (accountUser.id && selectedAddressId && addresses.some((address) => address.id === selectedAddressId)) return;
    const preferred = addresses.find((address) => address.principal) ?? addresses[0];
    if (preferred) applySavedAddress(preferred);
  }, [accountUser.id, addresses, addressesLoading, applySavedAddress, selectedAddressId]);

  useEffect(() => {
    if (culqiAvailable === null) return;
    if (!availablePayments.some((method) => method.id === payment)) {
      setPayment(availablePayments[0]?.id ?? "yape");
    }
  }, [availablePayments, culqiAvailable, payment]);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (productsLoading || !productsLoaded || productsError || unavailableLines.length > 0 || lines.length === 0) return;
    if (accountCheckoutBlocked) {
      setSubmitError("Completa los datos requeridos desde Mi cuenta antes de continuar.");
      return;
    }
    if (payment === "tarjeta" && culqiAvailable !== true) {
      setSubmitError("Culqi no está disponible. Elige otro método de pago.");
      return;
    }
    setProcessing(true);
    setProcessingStage("creating-order");
    setSubmitError(null);

    if (!acceptedTerms) {
      setSubmitError("Acepta los términos y la privacidad para continuar.");
      setProcessing(false);
      setProcessingStage("idle");
      return;
    }
    try {
      const order = await api.post("orders", {
        json: {
          lines: lines.map(({ id, qty }) => {
            const parsed = parseCartLineKey(id);
            return { productId: parsed.productId, variantId: parsed.variantId, qty };
          }),
          buyer: {
            name: buyerName.trim(),
            email: buyerEmail.trim(),
            phone: buyerPhone.trim(),
            dni: dni.trim(),
            documentKind,
            ruc: ruc.trim(),
            businessName: businessName.trim(),
          },
          shipping: {
            department: shippingDepartment.trim(),
            province: province.trim(),
            district: district.trim(),
            address: shippingAddress.trim(),
            method: shippingMethod,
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
      setProcessingStage("idle");
    }
  };

  if (rawLines.length === 0) {
    return (
      <div className="flex min-h-screen flex-col bg-[#faf8f1] font-sans dark:bg-background">
        <TopBar />
        <Navbar />
        <main className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-16 text-center">
          <ShoppingCart size={40} className="text-primary" />
          <h1 className="font-heading text-[24px] font-bold">No hay artículos para finalizar</h1>
          <p className="text-[13.5px] text-[#66736a]">Agrega artículos al carrito antes de ir al checkout.</p>
          <Link href="/catalogo" className="mt-2 rounded-lg bg-primary px-5 py-2.5 text-[13.5px] font-bold text-white">
            Ver catálogo
          </Link>
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (productsLoading || !productsLoaded || productsError || unavailableLines.length > 0) {
    return (
      <div className="flex min-h-screen flex-col bg-[#faf8f1] font-sans dark:bg-background">
        <TopBar />
        <Navbar />
        <main className="flex-1">
          <PageHero
            slot="Checkout"
            crumbs={[{ label: "Inicio", href: "/" }, { label: "Carrito", href: "/carrito" }, { label: "Checkout" }]}
            title="Verificando tu carrito"
            subtitle="Confirmamos los precios y la disponibilidad actuales antes de continuar."
          />
          <section className="mx-auto my-10 w-full max-w-xl rounded-xl bg-white p-6 text-center shadow-[0_1px_8px_rgba(0,0,0,0.08)]" aria-live="polite">
            {productsLoading || !productsLoaded ? (
              <p role="status" className="text-[14px] text-[#66736a]">Actualizando artículos y precios…</p>
            ) : productsError ? (
              <>
                <p role="alert" className="text-[14px] text-red-700">{productsError}</p>
                <button
                  type="button"
                  onClick={() => void refreshProducts()}
                  className="mt-4 rounded-lg bg-primary px-5 py-2.5 text-[13.5px] font-bold text-white hover:bg-primary-hover"
                >
                  Reintentar
                </button>
              </>
            ) : (
              <p role="alert" className="text-[14px] text-amber-900">
                Un artículo del carrito ya no está disponible en el catálogo. Ajusta el carrito para continuar.
              </p>
            )}
            <Link href="/carrito" className="mt-4 inline-flex items-center gap-2 text-[13px] font-bold text-primary hover:underline">
              Revisar carrito
              <ArrowRight size={14} />
            </Link>
          </section>
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#faf8f1] font-sans dark:bg-background">
      <TopBar />
      <Navbar />
      <main className="flex-1">
        <PageHero
            slot="Checkout"
          crumbs={[{ label: "Inicio", href: "/" }, { label: "Carrito", href: "/carrito" }, { label: "Checkout" }]}
          title="Finaliza tu compra"
          subtitle="Envía tu solicitud. Confirmaremos la disponibilidad con el productor antes de pedirte el adelanto del 50 %."
        />

        {/* Pasos */}
        <ol className="mx-auto flex w-full max-w-7xl items-center gap-1.5 overflow-x-auto px-4 py-6 sm:gap-3 sm:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Pasos de compra">
          {STEPS.map((s, i) => {
            const isCompleted = i < currentStep;
            const isActive = i === currentStep;
            return (
              <li key={s} className="flex min-w-0 flex-1 items-center gap-2">
                <button
                  type="button"
                  disabled={!isCompleted}
                  onClick={() => {
                    if (isCompleted) setCurrentStep(i);
                  }}
                  className={cn(
                    "flex items-center gap-2 text-left transition-opacity",
                    isCompleted ? "cursor-pointer hover:opacity-80" : "cursor-default"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12.5px] font-bold transition-all",
                      isActive
                        ? "bg-primary text-white shadow-sm ring-2 ring-primary/20"
                        : isCompleted
                          ? "bg-primary text-white"
                          : "bg-[#e5e8e3] text-[#66736a] dark:bg-[#25362a] dark:text-[#a4b0a7]"
                    )}
                  >
                    {isCompleted ? <Check size={14} className="stroke-[3]" /> : i + 1}
                  </span>
                  <span
                    className={cn(
                      "truncate text-[11px] min-[420px]:text-[12.5px]",
                      isActive
                        ? "font-bold text-[#17251c] dark:text-[#e8efe9]"
                        : isCompleted
                          ? "font-medium text-[#17251c] dark:text-[#c9d4cc]"
                          : "hidden text-[#66736a] min-[420px]:inline dark:text-[#7f9084]"
                    )}
                  >
                    {s}
                  </span>
                </button>
                {i < STEPS.length - 1 ? (
                  <span
                    aria-hidden
                    className={cn(
                      "h-0.5 min-w-3 flex-1 transition-colors",
                      i < currentStep ? "bg-primary" : "bg-[#e5e8e3] dark:bg-[#25362a]"
                    )}
                  />
                ) : null}
              </li>
            );
          })}
        </ol>

        <form onSubmit={submit} className="mx-auto grid w-full max-w-7xl gap-6 px-4 pb-10 sm:px-6 lg:grid-cols-[1fr_340px_250px]">
          {/* Columna formulario con transiciones de pasos */}
          <div className="min-w-0">
            <AnimatePresence mode="wait" initial={false}>
              {currentStep === 0 && (
                <motion.div
                  key="step-0-info"
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 16 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="space-y-5"
                >
                  <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] sm:p-6 dark:bg-card" aria-label="Información del comprador">
                    <SectionTitle icon={User} step="1" title="Información del comprador" subtitle="Completa tus datos para procesar tu pedido." />
                    {!isAccountCustomer ? (
                      <p role="alert" className="mt-4 rounded-lg bg-amber-50 p-3 text-[12px] text-amber-900">
                        Para solicitar un pedido, <Link href="/login" className="font-bold underline">inicia sesión</Link> o crea una cuenta de cliente.
                      </p>
                    ) : null}
                    {accountUser.id ? (
                      <p className="mt-4 rounded-lg bg-[#eef7f0] px-3 py-2 text-[12px] text-[#1a4d32] dark:bg-[#1b3427] dark:text-[#c9e6d4]">
                        Estos datos provienen de tu cuenta. Para cambiarlos, ve a{" "}
                        <Link href="/mi-cuenta/perfil" className="font-bold underline">Mi perfil</Link>.
                      </p>
                    ) : null}
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <label className="block text-[12.5px] font-bold">
                        Nombres y apellidos *
                        <input
                          name="name"
                          required
                          readOnly={isAccountCustomer}
                          value={buyerName}
                          onChange={(event) => {
                            buyerTouched.current.name = true;
                            setBuyerName(event.target.value);
                          }}
                          placeholder="Tu nombre completo"
                          autoComplete="name"
                          className={cn(inputClass, "mt-1.5 font-normal", isAccountCustomer && "cursor-not-allowed bg-[#f1f3f0] dark:bg-muted")}
                        />
                      </label>
                      <label className="block text-[12.5px] font-bold">
                        Correo electrónico *
                        <input
                          name="email"
                          type="email"
                          required
                          readOnly={isAccountCustomer}
                          value={buyerEmail}
                          onChange={(event) => {
                            buyerTouched.current.email = true;
                            setBuyerEmail(event.target.value);
                          }}
                          placeholder="tu@email.com"
                          autoComplete="email"
                          className={cn(inputClass, "mt-1.5 font-normal", isAccountCustomer && "cursor-not-allowed bg-[#f1f3f0] dark:bg-muted")}
                        />
                      </label>
                      <label className="block text-[12.5px] font-bold">
                        Teléfono *
                        <span className="mt-1.5 flex gap-2 font-normal">
                          <span className="rounded-lg border border-[#e5e8e3] bg-[#fafafa] px-3 py-2.5 text-[13px] text-[#66736a] dark:border-[#304036] dark:bg-muted dark:text-[#a4b0a7]">+51</span>
                          <input
                            name="phone"
                            required
                            readOnly={isAccountCustomer}
                            value={buyerPhone}
                            onChange={(event) => {
                              buyerTouched.current.phone = true;
                              setBuyerPhone(event.target.value);
                            }}
                            placeholder="987 654 321"
                            autoComplete="tel-national"
                            className={cn(inputClass, isAccountCustomer && "cursor-not-allowed bg-[#f1f3f0] dark:bg-muted")}
                          />
                        </span>
                      </label>
                      <label className="block text-[12.5px] font-bold">
                        DNI {documentKind === "boleta" ? <span className="font-normal text-[#929b94]">(opcional)</span> : null}
                        <input
                          name="dni"
                          inputMode="numeric"
                          value={dni}
                          onChange={(event) => setDni(event.target.value)}
                          placeholder="12345678"
                          className={cn(inputClass, "mt-1.5 font-normal")}
                        />
                      </label>
                      <label className="block text-[12.5px] font-bold sm:col-span-2">
                        Comprobante *
                        <span className="mt-1.5 grid gap-2 font-normal sm:grid-cols-2">
                          <button type="button" onClick={() => setDocumentKind("boleta")} className={cn("rounded-lg border px-3 py-2 text-left text-[13px] transition-colors", documentKind === "boleta" ? "border-primary bg-primary/5 font-bold" : "border-[#e5e8e3] dark:border-[#304036]")}>Boleta</button>
                          <button type="button" onClick={() => setDocumentKind("factura")} className={cn("rounded-lg border px-3 py-2 text-left text-[13px] transition-colors", documentKind === "factura" ? "border-primary bg-primary/5 font-bold" : "border-[#e5e8e3] dark:border-[#304036]")}>Factura</button>
                        </span>
                      </label>
                      {documentKind === "factura" ? (
                        <>
                          <label className="block text-[12.5px] font-bold">
                            RUC *
                            <input
                              name="ruc"
                              required
                              pattern="\d{11}"
                              value={ruc}
                              onChange={(event) => setRuc(event.target.value)}
                              placeholder="20123456789"
                              className={cn(inputClass, "mt-1.5 font-normal")}
                            />
                          </label>
                          <label className="block text-[12.5px] font-bold">
                            Razón social *
                            <input
                              name="businessName"
                              required
                              value={businessName}
                              onChange={(event) => setBusinessName(event.target.value)}
                              placeholder="Empresa SAC"
                              className={cn(inputClass, "mt-1.5 font-normal")}
                            />
                          </label>
                        </>
                      ) : null}
                    </div>
                    {accountProfileIncomplete ? (
                      <p role="alert" className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[12px] text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
                        Completa los datos obligatorios en <Link href="/mi-cuenta/perfil" className="font-bold underline">Mi perfil</Link> para continuar.
                      </p>
                    ) : null}
                  </section>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (validateStep0()) setCurrentStep(1);
                      }}
                      className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-[13.5px] font-bold text-white shadow-sm transition-all hover:bg-primary-hover hover:gap-3"
                    >
                      <span>Continuar al envío</span>
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </motion.div>
              )}

              {currentStep === 1 && (
                <motion.div
                  key="step-1-shipping"
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 16 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="space-y-5"
                >
                  <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] sm:p-6 dark:bg-card" aria-label="Dirección de envío">
                    <SectionTitle icon={MapPin} step="2" title="Dirección de envío" subtitle="Indícanos dónde deseas recibir tu pedido." />
                    {isAccountCustomer ? (
                      addressesLoading ? (
                        <p className="mt-4 rounded-xl bg-[#faf8f1] p-4 text-[12.5px] text-[#66736a] dark:bg-muted dark:text-[#a4b0a7]">
                          Cargando tus direcciones…
                        </p>
                      ) : selectedAccountAddress ? (
                        <div className="mt-4 space-y-3">
                          {addresses.length > 1 ? (
                            <label className="block text-[12.5px] font-bold">
                              Enviar a
                              <span className="relative mt-1.5 block font-normal">
                                <select
                                  value={selectedAccountAddress.id}
                                  onChange={(event) => {
                                    const selected = addresses.find((address) => address.id === event.target.value);
                                    if (selected) applySavedAddress(selected);
                                  }}
                                  className={cn(inputClass, "appearance-none pr-9")}
                                >
                                  {addresses.map((address) => (
                                    <option key={address.id} value={address.id}>
                                      {address.label}{address.principal ? " · Principal" : ""} — {address.district}, {address.department}
                                    </option>
                                  ))}
                                </select>
                                <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#66736a] dark:text-[#a4b0a7]" />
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
                                  {selectedAccountAddress.label}
                                  {selectedAccountAddress.principal ? (
                                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10.5px] text-primary dark:text-[#78c895]">Principal</span>
                                  ) : null}
                                </p>
                                <p className="mt-1 text-[12.5px] leading-relaxed text-[#344054] dark:text-[#d3ddd5]">{selectedAccountAddress.address}</p>
                                <p className="mt-1 text-[12px] text-[#66736a] dark:text-[#a4b0a7]">
                                  {selectedAccountAddress.district}, {selectedAccountAddress.province}, {selectedAccountAddress.department}
                                </p>
                              </div>
                            </div>
                            <Link href="/mi-cuenta/direcciones" className="mt-3 inline-flex text-[12px] font-bold text-primary hover:underline dark:text-[#78c895]">
                              Administrar mis direcciones
                            </Link>
                          </article>
                          <input type="hidden" name="department" value={selectedAccountAddress.department} />
                          <input type="hidden" name="province" value={selectedAccountAddress.province} />
                          <input type="hidden" name="district" value={selectedAccountAddress.district} />
                          <input type="hidden" name="address" value={selectedAccountAddress.address} />
                        </div>
                      ) : (
                        <p role="alert" className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-[12px] text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
                          Agrega una dirección en{" "}
                          <Link href="/mi-cuenta/direcciones" className="font-bold underline">Mis direcciones</Link> para continuar.
                        </p>
                      )
                    ) : (
                      <>
                        <div className="mt-4 grid gap-3 sm:grid-cols-3">
                          <label className="block text-[12.5px] font-bold">
                            Departamento *
                            <span className="relative mt-1.5 block font-normal">
                              <select
                                name="department"
                                required
                                value={shippingDepartment}
                                onChange={(event) => {
                                  addressSelectionHandled.current = true;
                                  setShippingDepartment(event.target.value);
                                  setProvince("");
                                  setDistrict("");
                                }}
                                autoComplete="address-level1"
                                className={cn(inputClass, "appearance-none pr-9")}
                              >
                                <option value="" disabled>Selecciona</option>
                                {PERU_DEPARTMENTS.map((department) => <option key={department}>{department}</option>)}
                              </select>
                              <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#66736a]" />
                            </span>
                          </label>
                          <label className="block text-[12.5px] font-bold">
                            Provincia *
                            <span className="relative mt-1.5 block font-normal">
                              <select name="province" required value={province} onChange={(event) => { addressSelectionHandled.current = true; setProvince(event.target.value); setDistrict(""); }} autoComplete="address-level2" className={cn(inputClass, "appearance-none pr-9")}>
                                <option value="" disabled>Selecciona</option>
                                {provinces.map((item) => <option key={item}>{item}</option>)}
                              </select>
                              <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#66736a]" />
                            </span>
                          </label>
                          <label className="block text-[12.5px] font-bold">
                            Distrito *
                            <span className="relative mt-1.5 block font-normal">
                              <select name="district" required value={district} onChange={(event) => { addressSelectionHandled.current = true; setDistrict(event.target.value); }} autoComplete="address-level3" className={cn(inputClass, "appearance-none pr-9")}>
                                <option value="" disabled>Selecciona</option>
                                {districts.map((item) => <option key={item}>{item}</option>)}
                              </select>
                              <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#66736a]" />
                            </span>
                          </label>
                        </div>
                        <label className="mt-3 block text-[12.5px] font-bold">
                          Dirección y referencia *
                          <textarea
                            name="address"
                            required
                            rows={2}
                            value={shippingAddress}
                            onChange={(event) => {
                              addressSelectionHandled.current = true;
                              setShippingAddress(event.target.value);
                            }}
                            placeholder="Ej. Av. Principal 123, frente a la plaza"
                            autoComplete="street-address"
                            className={cn(inputClass, "mt-1.5 resize-none font-normal")}
                          />
                        </label>
                      </>
                    )}
                  </section>

                  <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] sm:p-6 dark:bg-card" aria-label="Método de envío">
                    <SectionTitle icon={Truck} step="3" title="Entrega coordinada" subtitle="El flete está incluido en el precio; confirmaremos las condiciones de entrega." />
                  </section>

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => setCurrentStep(0)}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#e5e8e3] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#17251c] transition-colors hover:bg-[#f6f7f5] dark:border-[#304036] dark:bg-card dark:text-[#e8efe9]"
                    >
                      <ArrowLeft size={15} />
                      <span>Volver a información</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (validateStep1()) setCurrentStep(2);
                      }}
                      className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-[13.5px] font-bold text-white shadow-sm transition-all hover:bg-primary-hover hover:gap-3"
                    >
                      <span>Continuar al pago</span>
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </motion.div>
              )}

              {currentStep === 2 && (
                <motion.div
                  key="step-2-payment"
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 16 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="space-y-5"
                >
                  <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] sm:p-6 dark:bg-card" aria-label="Método de pago">
                    <SectionTitle icon={Wallet} step="4" title="Método de pago" subtitle="Elige tu forma de pago preferida para procesar el pedido." />
                    <p className="mt-2 text-[12px] text-[#66736a] dark:text-[#a4b0a7]">
                      No pagues todavía. Cuando confirmemos la disponibilidad pagarás el adelanto del 50 % con este método; el saldo se paga contra entrega.
                    </p>
                    {settings.paymentMethods.tarjeta && culqiAvailable === false ? (
                      <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[11.5px] text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
                        Culqi no está disponible porque falta completar su configuración en el servidor.
                      </p>
                    ) : null}
                    <div className="mt-4 space-y-2" role="radiogroup" aria-label="Método de pago">
                      {availablePayments.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          role="radio"
                          aria-checked={payment === m.id}
                          disabled={processing}
                          onClick={() => setPayment(m.id)}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                            payment === m.id ? "border-primary bg-primary/5 dark:bg-primary/10" : "border-[#e5e8e3] hover:border-primary dark:border-[#304036]"
                          )}
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f4f6f0] text-[11px] font-bold text-[#7c3aed] dark:bg-[#1b2b20]">
                            {m.badge ?? m.title[0]}
                          </span>
                          <span className="flex-1">
                            <span className="block text-[12.5px] font-bold text-[#17251c] dark:text-[#e8efe9]">{m.title}</span>
                            <span className="block text-[11.5px] text-[#66736a] dark:text-[#a4b0a7]">{m.subtitle}</span>
                          </span>
                          <span className={cn("flex h-5 w-5 items-center justify-center rounded-full border", payment === m.id ? "border-primary bg-primary text-white" : "border-[#c9cfcb] dark:border-[#405448]")}>
                            {payment === m.id ? <span aria-hidden className="h-2 w-2 rounded-full bg-white" /> : null}
                          </span>
                        </button>
                      ))}
                    </div>
                    {availablePayments.length === 0 ? <p role="alert" className="mt-2 text-[12px] text-red-700">No hay métodos de pago habilitados. Contáctanos para completar tu compra.</p> : null}
                  </section>

                  {submitError ? (
                    <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-[12.5px] text-red-700 dark:bg-red-950/40 dark:text-red-300">
                      {submitError}
                    </p>
                  ) : null}

                  <label className="flex items-start gap-2 text-[12.5px] text-[#475467] dark:text-[#a4b0a7]">
                    <input type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} className="mt-0.5 accent-primary" />
                    <span>Acepto los <Link href="/terminos" className="font-semibold text-primary underline">términos</Link> y la <Link href="/privacidad" className="font-semibold text-primary underline">privacidad</Link>.</span>
                  </label>

                  <div className="flex items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#e5e8e3] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#17251c] transition-colors hover:bg-[#f6f7f5] dark:border-[#304036] dark:bg-card dark:text-[#e8efe9]"
                    >
                      <ArrowLeft size={15} />
                      <span>Volver al envío</span>
                    </button>
                    <button
                      type="submit"
                      disabled={!acceptedTerms || processing || productsLoading || !productsLoaded || unavailableLines.length > 0 || availablePayments.length === 0 || accountCheckoutBlocked || culqiAvailable === null}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3.5 text-[14px] font-bold text-white shadow-md transition-all hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Lock size={15} />
                      {processing ? "Enviando solicitud..." : "Solicitar pedido"}
                      <ArrowRight size={15} />
                    </button>
                  </div>
                  <p className="text-center text-[11.5px] leading-relaxed text-[#66736a] dark:text-[#a4b0a7]">
                    La solicitud no reserva animales. Después de confirmar disponibilidad pagarás el adelanto desde Mi cuenta.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Resumen del pedido */}
          <div className="space-y-5">
            <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card" aria-label="Resumen de tu pedido">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-[14px] font-bold text-[#17251c] dark:text-[#e8efe9]">
                  <ShoppingCart size={16} className="text-primary" /> Resumen del pedido ({lines.length})
                </h2>
                <Link href="/carrito" className="text-[12px] font-semibold text-primary hover:underline">
                  Editar carrito
                </Link>
              </div>
              <ul className="mt-4 space-y-3">
                {lines.map(({ product, qty, lineTotal }) => (
                  <li key={product.id} className="flex items-center gap-3">
                    <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg">
                      <Image src={product.imageSrc} alt="" fill sizes="48px" className="object-cover" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-bold text-[#17251c] dark:text-[#e8efe9]">{product.name}</span>
                      <span className="block text-[11.5px] text-[#66736a] dark:text-[#a4b0a7]">
                        {product.price}
                        {product.unit ? ` ${product.unit}` : ""} · Cantidad: {qty}
                      </span>
                    </span>
                    <span className="text-[12.5px] font-bold text-[#17251c] dark:text-[#e8efe9]">{formatPEN(lineTotal)}</span>
                  </li>
                ))}
              </ul>
              <dl className="mt-4 space-y-1.5 border-t border-[#eef0ec] pt-3 text-[12.5px] dark:border-[#27382d]">
                <div className="flex justify-between">
                  <dt className="text-[#66736a] dark:text-[#a4b0a7]">Subtotal</dt>
                  <dd className="font-semibold text-[#17251c] dark:text-[#e8efe9]">{formatPEN(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#66736a] dark:text-[#a4b0a7]">Envío</dt>
                  <dd className="font-semibold text-[#17251c] dark:text-[#e8efe9]">Incluido</dd>
                </div>
                {wholesaleCents > 0 ? (
                  <div className="flex justify-between">
                    <dt className="text-[#66736a] dark:text-[#a4b0a7]">Descuento mayorista ({animals} animales)</dt>
                    <dd className="font-semibold text-primary">−{formatPEN(wholesaleCents / 100)}</dd>
                  </div>
                ) : null}
                <div className="flex justify-between">
                  <dt className="text-[#66736a] dark:text-[#a4b0a7]">IGV</dt>
                  <dd className="font-semibold text-[#17251c] dark:text-[#e8efe9]">Exonerado</dd>
                </div>
                <div className="flex justify-between rounded-lg bg-[#faf8f1] px-3 py-2 text-[13.5px] font-bold dark:bg-muted">
                  <dt className="text-[#17251c] dark:text-[#e8efe9]">Total del pedido</dt>
                  <dd className="text-primary">{formatPEN(estimatedTotalCents / 100)}</dd>
                </div>
                <div className="flex justify-between pt-1">
                  <dt className="text-[#66736a] dark:text-[#a4b0a7]">Adelanto (50 %) tras confirmar</dt>
                  <dd className="font-bold text-[#17251c] dark:text-[#e8efe9]">{formatPEN(paymentSplit.firstCents / 100)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#66736a] dark:text-[#a4b0a7]">Saldo contra entrega</dt>
                  <dd className="font-semibold text-[#17251c] dark:text-[#e8efe9]">{formatPEN(paymentSplit.secondCents / 100)}</dd>
                </div>
              </dl>
              <p className="mt-2 text-[11px] text-[#66736a] dark:text-[#a4b0a7]">{IGV_EXEMPT_LABEL}: venta de animales vivos. El total final se confirma al registrar la solicitud.</p>
              {animalsToWholesale > 0 && animals > 0 ? (
                <p className="mt-2 rounded-lg bg-primary/5 px-3 py-2 text-[11.5px] text-[#344054] dark:text-[#a4b0a7]">
                  Desde {settings.wholesale.minAnimals} animales por pedido descontamos {formatPEN(settings.wholesale.discountPerAnimalCents / 100)} por animal. Te faltan {animalsToWholesale}.
                </p>
              ) : null}
            </section>
          </div>

          {/* Confianza */}
          <aside className="space-y-3 lg:sticky lg:top-24 lg:self-start" aria-label="Compra protegida">
            {[
              { icon: ShieldCheck, title: "Compra segura y confiable", text: "Tu información está protegida y tus datos se utilizan solo para procesar tu pedido." },
              { icon: Package, title: "Disponibilidad confirmada", text: "Verificamos tu pedido con el productor antes de cobrarte." },
              { icon: Wallet, title: "Pago en dos partes", text: "50 % de adelanto al confirmar y 50 % contra entrega." },
              { icon: Truck, title: "Flete incluido", text: "Envío a todo el Perú sin costo adicional." },
              { icon: Leaf, title: "Asesoría personalizada", text: "Te orientamos en tu compra." },
              { icon: HeartHandshake, title: "Proveedores seleccionados", text: "Ovinos y camélidos de los Andes peruanos." },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex gap-2.5 rounded-xl bg-white p-3.5 shadow-[0_1px_8px_rgba(0,0,0,0.08)]">
                <Icon size={20} className="shrink-0 text-primary" />
                <p className="text-[12px] leading-snug text-[#66736a]">
                  <strong className="block text-[12.5px] text-[#17251c]">{title}</strong>
                  {text}
                </p>
              </div>
            ))}
            <div className="overflow-hidden rounded-xl bg-white shadow-[0_1px_8px_rgba(0,0,0,0.08)]">
              <div className="relative h-28">
                <Image src="/images/auth-hero.jpg" alt="Camélidos en los Andes" fill sizes="250px" className="object-cover" />
              </div>
              <div className="p-4">
                <p className="text-[13px] font-bold">¿Tienes alguna consulta?</p>
                <p className="mt-0.5 text-[12px] text-[#66736a]">Escríbenos por WhatsApp y te ayudamos en el proceso de compra.</p>
                <a
                  href={`https://wa.me/${settings.whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-[12.5px] font-bold text-white hover:bg-primary-hover"
                >
                  <WhatsappIcon size={15} />
                  Chatear ahora
                  <ArrowRight size={14} />
                </a>
              </div>
            </div>
          </aside>
        </form>

        <TrustStrip />
        <NewsletterCTA />
      </main>
      <SiteFooter />
      <PaymentProcessingOverlay stage={processingStage} />
    </div>
  );
}
