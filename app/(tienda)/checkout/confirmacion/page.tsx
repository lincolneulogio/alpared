"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Box,
  CalendarDays,
  Check,
  Copy,
  CreditCard,
  HeartHandshake,
  Mail,
  MapPin,
  PackageCheck,
  Truck,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { TopBar, Navbar, SiteFooter } from "@/components/home";
import { NewsletterCTA } from "@/components/catalog/NewsletterCTA";
import { fireCheckoutConfetti, fireMiniCelebration } from "@/lib/confetti";
import {
  PageHero,
  RelatedCarousel,
  TrustStrip,
  WhatsappIcon,
  formatPEN,
  type PaymentMethod,
} from "@/components/cart";
import { api } from "@/lib/http";
import { useSiteSnapshot } from "@/lib/site/use-site";

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  yape: "Yape",
  transferencia: "Transferencia bancaria",
  efectivo: "Pago en efectivo",
  tarjeta: "Tarjeta",
};

type ConfirmationOrder = {
  id: string;
  number: string;
  date: string;
  lines: {
    product: { id: string; name: string; description: string; imageSrc: string; unit: string | null };
    qty: number;
    lineTotal: number;
  }[];
  subtotal: number;
  shippingCost: number;
  total: number;
  buyer: { name: string; phone: string };
  shipping: { department: string; province: string; district: string; address: string; method: "nacional" | "recojo" };
  payment: PaymentMethod;
  paymentReference: string | null;
  paymentStatus: "pendiente" | "confirmado" | "rechazado" | "reembolso";
  sourcingStatus: "pendiente" | "confirmado" | null;
  status: "pendiente" | "confirmado" | "preparando" | "en-camino" | "entregado" | "cancelado";
};

const PAYMENT_STATUS_LABELS: Record<ConfirmationOrder["paymentStatus"], string> = {
  pendiente: "Pendiente de verificación",
  confirmado: "Confirmado",
  rechazado: "Rechazado",
  reembolso: "Reembolsado",
};

const ORDER_STATUS_LABELS: Record<ConfirmationOrder["status"], string> = {
  pendiente: "Pago pendiente",
  confirmado: "Confirmado",
  preparando: "En preparación",
  "en-camino": "En camino",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

export default function ConfirmacionPage() {
  const { settings, content } = useSiteSnapshot();
  const [order, setOrder] = useState<ConfirmationOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const confettiFired = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const orderId = new URLSearchParams(window.location.search).get("id");
    const accessToken = window.location.hash.slice(1);

    if (!orderId) {
      setLoading(false);
      return () => {
        cancelled = true;
      };
    }

    api.get(`orders/${encodeURIComponent(orderId)}`, {
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
      cache: "no-store",
    })
      .json<ConfirmationOrder>()
      .then((result) => {
        if (!cancelled) setOrder(result);
      })
      .catch(() => {
        if (!cancelled) setOrder(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Micro-animación de celebración de compra (canvas-confetti)
  useEffect(() => {
    if (order && !confettiFired.current) {
      confettiFired.current = true;
      const timer = window.setTimeout(() => {
        fireCheckoutConfetti();
      }, 350);
      return () => window.clearTimeout(timer);
    }
  }, [order]);

  if (!order) {
    return (
      <div className="flex min-h-screen flex-col bg-[#faf8f1] font-sans dark:bg-background">
        <TopBar />
        <Navbar />
        <main className="flex flex-1 items-center justify-center px-4 py-16">
          <div className="text-center">
            <p className="font-heading text-xl font-bold text-[#17251c]">
              {loading ? "Cargando tu pedido..." : "No encontramos este pedido o no tienes acceso."}
            </p>
            {!loading ? (
              <Link href="/catalogo" className="mt-4 inline-block text-primary underline">
                Volver a la tienda
              </Link>
            ) : null}
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const paymentConfirmed = order.paymentStatus === "confirmado";

  const copyNumber = async (event?: React.MouseEvent) => {
    try {
      await navigator.clipboard.writeText(order.number);
      setCopied(true);
      fireMiniCelebration(event);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#faf8f1] font-sans dark:bg-background">
      <TopBar />
      <Navbar />
      <main className="flex-1">
        <PageHero
          slot="Checkout"
          crumbs={[{ label: "Inicio", href: "/" }, { label: "Confirmación de pedido" }]}
          title="¡Recibimos tu pedido!"
          subtitle={paymentConfirmed ? "Tu pedido quedó registrado y el pago está confirmado." : order.sourcingStatus === "pendiente" ? "Tu solicitud quedó registrada. Confirmaremos la disponibilidad con el productor antes de pedirte el adelanto del 50 %." : "Tu pedido quedó registrado. Revisa el estado desde tu cuenta."}
        />

        <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_340px]">
          {/* Columna principal */}
          <div className="space-y-5">
            <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] sm:p-6 dark:bg-card" aria-label="Pedido recibido">
              <div className="flex items-center gap-4">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.1, rotate: 6 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={(event) => fireMiniCelebration(event)}
                  aria-label="Celebrar pedido con confeti"
                  title="¡Haz clic para celebrar!"
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary shadow-lg cursor-pointer transition-colors hover:bg-primary-hover"
                >
                  <Check size={26} className="text-white" strokeWidth={3} />
                </motion.button>
                <div>
                  <h2 className="font-heading text-[20px] font-bold text-[#17251c] dark:text-[#e8efe9]">¡Pedido recibido!</h2>
                  <p className="text-[12.5px] text-[#66736a] dark:text-[#a4b0a7]">
                    {paymentConfirmed ? "Hemos recibido tu pedido y el pago fue confirmado." : order.sourcingStatus === "pendiente" ? "Confirmaremos la disponibilidad con los productores. No realices ningún pago todavía: después pagarás un adelanto del 50 % y el saldo contra entrega." : "Hemos recibido tu pedido. El pago queda pendiente de confirmación."}
                  </p>
                  <p className="mt-2 text-[12.5px] text-[#66736a] dark:text-[#a4b0a7]">
                    Puedes revisar el estado en <Link href={`/mi-cuenta/pedidos/${order.id}`} className="font-bold text-primary underline">Mi cuenta</Link>.
                  </p>
                </div>
              </div>

              <dl className="mt-5 grid gap-3 rounded-xl bg-[#faf8f1] p-4 sm:grid-cols-3">
                <div>
                  <dt className="flex items-center gap-1.5 text-[11.5px] font-bold text-[#66736a]">
                    <HeartHandshake size={13} /> Número de pedido
                  </dt>
                  <dd className="mt-1 flex items-center gap-2 text-[13.5px] font-bold">
                    {order.number}
                    <button
                      type="button"
                      onClick={copyNumber}
                      aria-label="Copiar número de pedido"
                      className="rounded-md p-1 text-[#66736a] hover:bg-white hover:text-primary"
                    >
                      {copied ? <Check size={14} className="text-[#1a7f4b]" /> : <Copy size={14} />}
                    </button>
                  </dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 text-[11.5px] font-bold text-[#66736a]">
                    <CalendarDays size={13} /> Fecha de compra
                  </dt>
                  <dd className="mt-1 text-[13px] font-semibold">{order.date}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 text-[11.5px] font-bold text-[#66736a]">
                    <PackageCheck size={13} /> Estado del pedido
                  </dt>
                  <dd className={`mt-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-bold ${order.status === "pendiente" ? "bg-amber-500/10 text-amber-800 dark:bg-amber-400/10 dark:text-amber-200" : order.status === "cancelado" ? "bg-zinc-100 text-zinc-600 dark:bg-zinc-500/15 dark:text-zinc-300" : "bg-[#1a7f4b]/10 text-[#1a7f4b] dark:text-[#78c895]"}`}>
                    <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${order.status === "pendiente" ? "bg-amber-500" : order.status === "cancelado" ? "bg-zinc-500" : "bg-[#1a7f4b]"}`} />
                    {order.sourcingStatus === "pendiente" && order.status === "pendiente" ? "Disponibilidad por confirmar" : ORDER_STATUS_LABELS[order.status]}
                  </dd>
                  <p className="text-[11.5px] text-[#66736a]">Pago {PAYMENT_STATUS_LABELS[order.paymentStatus].toLowerCase()}</p>
                </div>
              </dl>
            </section>

            <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] sm:p-6" aria-label="Resumen de tu pedido">
              <h2 className="font-heading text-[16px] font-bold">Resumen de tu pedido</h2>
              <ul className="mt-4 space-y-4">
                {order.lines.map(({ product, qty, lineTotal }) => (
                  <li key={product.id} className="flex items-center gap-3">
                    <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg">
                      <Image src={product.imageSrc} alt="" fill sizes="56px" className="object-cover" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-bold">{product.name}</span>
                      <span className="block line-clamp-1 text-[11.5px] text-[#66736a]">{product.description}</span>
                    </span>
                    <span className="text-[12px] text-[#66736a]">
                      Cant.: {qty}
                    </span>
                    <span className="min-w-20 text-right text-[13px] font-bold">{formatPEN(lineTotal)}</span>
                  </li>
                ))}
              </ul>
              <dl className="mt-4 space-y-1.5 border-t border-[#eef0ec] pt-3 text-[13px]">
                <div className="flex justify-between">
                  <dt className="text-[#66736a]">Subtotal</dt>
                  <dd className="font-semibold">{formatPEN(order.subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#66736a]">Envío</dt>
                  <dd className="font-semibold">{order.shippingCost === 0 ? order.sourcingStatus ? "Incluido" : "Gratis" : formatPEN(order.shippingCost)}</dd>
                </div>
                <div className="flex justify-between rounded-lg bg-[#faf8f1] px-3 py-2.5 text-[14px] font-bold">
                  <dt>Total del pedido</dt>
                  <dd className="text-primary">{formatPEN(order.total)}</dd>
                </div>
              </dl>
            </section>

            <RelatedCarousel />
          </div>

          {/* Columna lateral */}
          <div className="space-y-5 lg:sticky lg:top-24 lg:self-start">
            <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)]" aria-label="Qué sigue">
              <h2 className="text-[14px] font-bold">¿Qué sigue?</h2>
              <ol className="mt-4 space-y-0">
                {[
                  { icon: Check, title: "Pedido recibido", text: `${order.date}. Hemos registrado tu pedido.`, done: true },
                  { icon: CreditCard, title: paymentConfirmed ? "Pago confirmado" : order.sourcingStatus === "pendiente" ? "Confirmando disponibilidad" : order.paymentStatus === "rechazado" ? "Pago rechazado" : order.paymentStatus === "reembolso" ? "Pago reembolsado" : "Pago pendiente", text: paymentConfirmed ? "El pago de tu pedido fue confirmado." : order.sourcingStatus === "pendiente" ? "Te avisaremos cuando puedas pagar el adelanto del 50 %." : "Revisa las instrucciones de pago en Mi cuenta.", done: paymentConfirmed, current: !paymentConfirmed && order.paymentStatus === "pendiente" },
                  { icon: Box, title: "Preparando tu envío", text: "Compramos tus animales al productor y preparamos la documentación sanitaria tras validar el adelanto." },
                  { icon: Truck, title: "En camino", text: "Te notificaremos cuando tu pedido sea emitido." },
                  { icon: PackageCheck, title: "Entregado", text: "Tu pedido llegará a la dirección indicada." },
                ].map(({ icon: Icon, title, text, done, current }, i) => (
                  <li key={title} className="relative flex gap-3 pb-5 last:pb-0">
                    {i < 4 ? <span aria-hidden className="absolute top-8 left-[13px] h-[calc(100%-2rem)] w-px bg-[#e5e8e3]" /> : null}
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                        done ? "bg-[#1a7f4b] text-white" : current ? "bg-primary text-white" : "bg-[#eef0ec] text-[#66736a] dark:bg-[#243229] dark:text-[#a4b0a7]"
                      }`}
                    >
                      {done ? <Check size={14} strokeWidth={3} /> : <Icon size={14} />}
                    </span>
                    <span>
                      <span className="block text-[12.5px] font-bold">
                        {i + 1}. {title}
                      </span>
                      <span className="block text-[11.5px] text-[#66736a]">{text}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </section>

            <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)]" aria-label="Información de envío">
              <h2 className="flex items-center gap-1.5 text-[13px] font-bold">
                <MapPin size={15} className="text-primary" /> Información de envío
              </h2>
              <p className="mt-2 text-[12.5px] font-bold">{order.buyer.name}</p>
              <p className="text-[12px] text-[#66736a]">
                {order.shipping.address}
                <span className="block">
                  {order.shipping.district}, {order.shipping.province}, {order.shipping.department}
                </span>
                Teléfono: {order.buyer.phone}
              </p>
              <div className="mt-4 space-y-3 border-t border-[#eef0ec] pt-3 text-[12.5px]">
                <p className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-bold">
                    <Truck size={15} className="text-primary" /> Método de envío
                  </span>
                </p>
                <p className="text-[12px] text-[#66736a]">
                  {order.sourcingStatus ? "Entrega coordinada según disponibilidad" : order.shipping.method === "nacional" ? "Envío a nivel nacional · 3 – 7 días hábiles" : "Recojo coordinado"}
                  <span className="block text-right font-bold text-[#17251c]">
                    {order.shippingCost === 0 ? order.sourcingStatus ? "Incluido" : "Gratis" : formatPEN(order.shippingCost)}
                  </span>
                </p>
                <p className="flex items-center justify-between gap-2 border-t border-[#eef0ec] pt-3">
                  <span className="flex items-center gap-2 font-bold">
                    <CreditCard size={15} className="text-primary" /> Método de pago
                  </span>
                </p>
                <p className="flex items-center gap-2 text-[12px] text-[#66736a]">
                  <span className="rounded-md bg-[#7c3aed]/10 px-2 py-1 text-[11px] font-bold text-[#7c3aed]">
                    {PAYMENT_LABELS[order.payment]}
                  </span>
                  {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                </p>
                {order.paymentReference ? <p className="text-[12px] text-[#66736a]">Referencia registrada: <strong className="text-[#17251c]">{order.paymentReference}</strong></p> : null}
              </div>
            </section>

            <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)]" aria-label="Ayuda">
              <h2 className="text-[13px] font-bold">¿Necesitas ayuda?</h2>
              <p className="mt-1 text-[12px] text-[#66736a]">
                Si tienes alguna consulta sobre tu pedido, puedes contactarnos por WhatsApp o por correo.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <a
                  href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-[12px] font-bold text-white hover:bg-primary-hover"
                >
                  <WhatsappIcon size={14} />
                  WhatsApp
                </a>
                <a
                  href={`mailto:${content.contactEmail || settings.email}`}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-primary/30 px-3 py-2 text-[12px] font-bold text-primary hover:bg-primary hover:text-white dark:text-[#78c895]"
                >
                  <Mail size={13} />
                  Enviar correo
                </a>
              </div>
              <Link
                href="/catalogo"
                className="mt-3 flex items-center justify-center gap-1.5 text-[12.5px] font-semibold text-primary hover:underline dark:text-[#78c895]"
              >
                Seguir comprando
                <ArrowRight size={14} />
              </Link>
            </section>
          </div>
        </div>

        <TrustStrip />
        <NewsletterCTA />
      </main>
      <SiteFooter />
    </div>
  );
}
