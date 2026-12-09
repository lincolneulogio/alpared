"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Box,
  CalendarDays,
  Check,
  CreditCard,
  MapPin,
  PackageCheck,
  Truck,
} from "lucide-react";
import { formatPEN, WhatsappIcon } from "@/components/cart";
import { AccountShell, useAccount } from "@/components/cuenta";
import type { AccountOrder } from "@/lib/store/account-store";
import { cn } from "@/lib/utils";
import { useSiteSnapshot } from "@/lib/site/use-site";
import { api, readApiError } from "@/lib/http";
import { env } from "@/lib/env";
import { openCulqiCheckout } from "@/components/checkout/culqi-browser";

const ORDER_STAGES = ["Adelanto confirmado", "Preparación y documentos", "En camino", "Entregado"];
const STAGE_ICONS = [BadgeCheck, Box, Truck, PackageCheck];
const PAYMENT_STATUS_LABEL = {
  pendiente: "Pendiente",
  confirmado: "Confirmado",
  rechazado: "Rechazado",
  reembolso: "Reembolsado",
} as const;

function getStageIndex(status: AccountOrder["status"]): number {
  switch (status) {
    case "pendiente": return -1;
    case "confirmado": return 0;
    case "preparando": return 1;
    case "en-camino": return 2;
    case "entregado": return 3;
    case "cancelado": return -1;
    default: return 0;
  }
}

export function OrderDetailView({ orderId }: { orderId: string }) {
  const { settings, content } = useSiteSnapshot();
  const { getOrder, ordersLoading, user } = useAccount();
  const order = getOrder(orderId);
  const queryClient = useQueryClient();
  const [reference, setReference] = useState("");
  const [paying, setPaying] = useState(false);
  const [submittedCharge, setSubmittedCharge] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState("");
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelMessage, setCancelMessage] = useState("");

  async function cancelOrder(current: AccountOrder) {
    setCancelling(true); setCancelMessage("");
    try {
      await api.post(`account/orders/${encodeURIComponent(current.id)}/cancel`);
      setConfirmingCancel(false);
    } catch (cause) {
      setCancelMessage(await readApiError(cause, "No se pudo cancelar el pedido."));
    } finally {
      await queryClient.invalidateQueries({ queryKey: ["account"] });
      setCancelling(false);
    }
  }

  async function payCard(current: AccountOrder) {
    if (!env.NEXT_PUBLIC_CULQI_PUBLIC_KEY) {
      setPaymentMessage("El pago con tarjeta no está configurado. Contacta a AlpaRed.");
      return;
    }
    setPaying(true); setPaymentMessage("");
    let sent = false;
    try {
      const token = await openCulqiCheckout({
        publicKey: env.NEXT_PUBLIC_CULQI_PUBLIC_KEY, amountCents: Math.round((current.deposit ?? current.total) * 100),
        title: settings.storeName, email: user.email,
      });
      sent = true;
      setSubmittedCharge(true);
      await api.post(`orders/${encodeURIComponent(current.id)}/pay`, { json: { token }, timeout: 30000 });
      setPaymentMessage(current.deposit == null ? "Pago confirmado." : "Adelanto confirmado.");
    } catch (cause) {
      setPaymentMessage(sent
        ? await readApiError(cause, "No se pudo verificar el pago. No vuelvas a pagar; contacta a AlpaRed.")
        : cause instanceof Error ? cause.message : "No se pudo abrir Culqi.");
    } finally {
      await queryClient.invalidateQueries({ queryKey: ["account"] });
      setPaying(false);
    }
  }

  async function sendReference(current: AccountOrder) {
    setPaying(true); setPaymentMessage("");
    try {
      await api.post(`orders/${encodeURIComponent(current.id)}/payment-reference`, { json: { reference } });
      setPaymentMessage("Referencia registrada. AlpaRed verificará el pago.");
      await queryClient.invalidateQueries({ queryKey: ["account"] });
    } catch (cause) {
      setPaymentMessage(await readApiError(cause, "No se pudo registrar la referencia."));
    } finally { setPaying(false); }
  }

  if (!order && ordersLoading) {
    return (
      <AccountShell
        crumbs={[{ label: "Inicio", href: "/" }, { label: "Mis pedidos", href: "/mi-cuenta/pedidos" }, { label: orderId }]}
        title={`Pedido #${orderId}`}
        subtitle="Cargando los datos de tu pedido."
      >
        <p className="rounded-xl bg-white p-10 text-center text-[13px] text-[#66736a] shadow-[0_1px_8px_rgba(0,0,0,0.08)]">
          Cargando pedido...
        </p>
      </AccountShell>
    );
  }

  if (!order) {
    return (
      <AccountShell
        crumbs={[{ label: "Inicio", href: "/" }, { label: "Mis pedidos", href: "/mi-cuenta/pedidos" }, { label: orderId }]}
        title={`Pedido #${orderId}`}
        subtitle="No encontramos este pedido."
      >
        <p className="rounded-xl bg-white p-10 text-center text-[13px] text-[#66736a] shadow-[0_1px_8px_rgba(0,0,0,0.08)]">
          El pedido no existe.{" "}
          <Link href="/mi-cuenta/pedidos" className="font-bold text-primary hover:underline">
            Volver a mis pedidos
          </Link>
        </p>
      </AccountShell>
    );
  }

  const stageIndex = getStageIndex(order.status);
  const canCancel = order.status === "pendiente" && order.paymentStatus === "pendiente"
    && !order.cardAttemptStatus && !order.paymentReference && !submittedCharge && !paying;
  const showEnCamino = order.status === "en-camino";
  const twoPart = order.deposit != null && Boolean(order.sourcingStatus);
  const firstCharge = order.deposit ?? order.total;
  const balance = twoPart ? Math.round((order.total - firstCharge) * 100) / 100 : 0;

  return (
    <AccountShell
      crumbs={[
        { label: "Inicio", href: "/" },
        { label: "Mi cuenta", href: "/mi-cuenta" },
        { label: "Mis pedidos", href: "/mi-cuenta/pedidos" },
        { label: order.number },
      ]}
      title={`Pedido ${order.number}`}
      subtitle={`Realizado el ${order.dateLabel}.`}
    >
      <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-5">
          {/* Estado */}
          <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)]" aria-label="Estado de tu pedido">
            <h2 className="font-heading text-[16px] font-bold">Estado de tu pedido</h2>
            {order.status === "cancelado" ? (
              <p className="mt-3 rounded-lg bg-zinc-100 p-4 text-[13px] text-zinc-600">
                Este pedido fue cancelado.
              </p>
            ) : order.status === "pendiente" ? (
              <p className="mt-3 rounded-lg bg-amber-50 p-4 text-[13px] text-amber-800">
                {order.sourcingStatus === "pendiente"
                  ? "Estamos confirmando la disponibilidad y el precio con los productores. No realices ningún pago todavía."
                  : order.sourcingStatus === "confirmado"
                    ? twoPart
                      ? `La disponibilidad está confirmada. Paga el adelanto del 50 % (${formatPEN(firstCharge)}) para que compremos tus animales al productor.`
                      : "La disponibilidad y el total están confirmados. Puedes realizar el pago indicado abajo."
                    : "El pago sigue pendiente de confirmación."}
              </p>
            ) : (
              <ol className="mt-5 grid grid-cols-4 gap-2">
                {ORDER_STAGES.map((label, i) => {
                  const done = i < stageIndex;
                  const current = i === stageIndex;
                  const Icon = STAGE_ICONS[i];
                  return (
                    <li key={label} className="relative text-center">
                      {i < 3 ? (
                        <span
                          aria-hidden
                          className={cn("absolute top-4 right-[-50%] left-[50%] h-0.5", i < stageIndex ? "bg-primary" : "bg-[#e5e8e3]")}
                        />
                      ) : null}
                      <span
                        className={cn(
                          "relative mx-auto flex h-8 w-8 items-center justify-center rounded-full text-[12px] font-bold",
                          done ? "bg-primary text-white" : current ? "bg-white text-primary ring-2 ring-primary" : "bg-[#eef0ec] text-[#66736a]"
                        )}
                      >
                        {done ? <Check size={15} strokeWidth={3} /> : <Icon size={15} />}
                      </span>
                      <p className="mt-2 text-[11px] leading-tight font-bold">{label}</p>
                      <p className="text-[10.5px] text-[#66736a]">{done || current ? order.dateLabel : "Pendiente"}</p>
                    </li>
                  );
                })}
              </ol>
            )}

            {canCancel ? (
              <div className="mt-3 border-t border-[#eef0ec] pt-3 text-[12.5px]">
                {confirmingCancel ? (
                  <div className="space-y-2">
                    <p className="text-[#344054]">¿Seguro que quieres cancelar este pedido? No se realizará ningún cobro.</p>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" disabled={cancelling} onClick={() => void cancelOrder(order)} className="rounded-lg bg-red-600 px-3 py-2 font-bold text-white hover:bg-red-700 disabled:opacity-50">
                        {cancelling ? "Cancelando…" : "Sí, cancelar pedido"}
                      </button>
                      <button type="button" disabled={cancelling} onClick={() => setConfirmingCancel(false)} className="rounded-lg border border-[#e5e8e3] px-3 py-2 font-bold hover:border-primary hover:text-primary">
                        Mantener pedido
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="flex flex-wrap items-center justify-between gap-2 text-[#66736a]">
                    Puedes cancelar sin costo mientras no hayas pagado el adelanto.
                    <button type="button" onClick={() => setConfirmingCancel(true)} className="rounded-lg border border-red-200 px-3 py-1.5 font-bold text-red-700 hover:bg-red-50">
                      Cancelar pedido
                    </button>
                  </p>
                )}
                {cancelMessage ? <p role="alert" className="mt-2 text-red-700">{cancelMessage}</p> : null}
              </div>
            ) : null}

            {showEnCamino ? (
              <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_220px]">
                <p className="flex gap-3 rounded-lg bg-[#eef7f0] p-4 text-[12.5px] text-[#344054]">
                  <Truck size={22} className="shrink-0 text-primary" />
                  <span>
                    <strong className="block text-[13px] text-[#17251c]">Tu pedido está en camino</strong>
                    Tu pedido está en ruta a la dirección indicada.{twoPart && order.balanceStatus !== "confirmado" ? ` Al recibirlo pagarás el saldo de ${formatPEN(balance)}.` : " Te notificaremos cuando llegue."}
                  </span>
                </p>
                <p className="rounded-lg bg-[#faf3e3] p-4 text-[12px] text-[#475467]">
                  <CalendarDays size={18} className="text-[#8a5f06]" />
                  <strong className="mt-1 block text-[12.5px] text-[#17251c]">Entrega estimada</strong>
                  Aún no hay una fecha de entrega registrada.
                </p>
              </div>
            ) : null}
          </section>

          {/* Artículos */}
          <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)]" aria-label="Artículos comprados">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-[16px] font-bold">Artículos comprados ({order.lines.length})</h2>
              <Link href="/catalogo" className="text-[12px] font-bold text-primary hover:underline">
                Ver el catálogo →
              </Link>
            </div>
            <ul className="mt-4 space-y-4">
              {order.lines.map((l) => {
                return (
                  <li key={l.productId} className="flex items-center gap-3">
                    <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg">
                      <Image src={l.imageSrc} alt="" fill sizes="56px" className="object-cover" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-bold">{l.productName}</span>
                      <span className="block text-[11.5px] text-[#66736a]">Cant.: {l.qty}</span>
                    </span>
                    <span className="text-right text-[12px]">
                      <span className="block font-bold">{formatPEN(l.unitPriceCents / 100)}</span>
                    </span>
                    <span className="min-w-16 text-right text-[12.5px] font-bold">{formatPEN(l.lineTotalCents / 100)}</span>
                  </li>
                );
              })}
            </ul>
            <dl className="mt-4 space-y-1 border-t border-[#eef0ec] pt-3 text-[12.5px]">
              <div className="flex justify-between">
                <dt className="text-[#66736a]">Subtotal</dt>
                <dd className="font-semibold">{formatPEN(order.subtotal)}</dd>
              </div>
              {order.discount ? (
                <div className="flex justify-between">
                  <dt className="text-[#66736a]">Descuento mayorista</dt>
                  <dd className="font-semibold text-primary">−{formatPEN(order.discount)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between">
                <dt className="text-[#66736a]">Flete</dt>
                <dd className="font-semibold">{order.shipping === 0 ? order.sourcingStatus ? "Incluido" : "Gratis" : formatPEN(order.shipping)}</dd>
              </div>
              {twoPart ? (
                <div className="flex justify-between">
                  <dt className="text-[#66736a]">IGV</dt>
                  <dd className="font-semibold">Exonerado</dd>
                </div>
              ) : null}
              <div className="flex justify-between rounded-lg bg-[#eef7f0] px-3 py-2 text-[13.5px] font-bold">
                <dt>Total del pedido</dt>
                <dd>{formatPEN(order.total)}</dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Lateral */}
        <div className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)]" aria-label="Información de entrega">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-[13.5px] font-bold">
                <MapPin size={15} className="text-primary" /> Información de entrega
              </h2>
              <Link href="/mi-cuenta/direcciones" className="rounded-md border border-[#e5e8e3] px-2.5 py-1 text-[11px] font-bold hover:border-primary hover:text-primary">
                Cambiar dirección
              </Link>
            </div>
            <p className="mt-3 text-[12.5px] font-bold">{order.buyerName}</p>
            <p className="mt-1 text-[12px] leading-relaxed text-[#66736a]">{order.address}</p>
            <p className="mt-1 text-[12px] text-[#66736a]">Teléfono: {order.buyerPhone}</p>
            <p className="mt-2 border-t border-[#eef0ec] pt-2 text-[12px] text-[#66736a]">
              Envío: <strong className="capitalize">{order.shipmentStatus}</strong>
              {order.shipmentCarrier ? ` · ${order.shipmentCarrier}` : ""}
              {order.shipmentTracking ? ` · Guía ${order.shipmentTracking}` : ""}
            </p>
          </section>

          <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)]" aria-label="Información de pago">
            <h2 className="flex items-center gap-1.5 text-[13.5px] font-bold">
              <CreditCard size={15} className="text-primary" /> Información de pago
            </h2>
            <p className="mt-3 text-[12px] font-bold text-[#66736a]">Método de pago</p>
            <p className="mt-1 flex items-center gap-2 text-[12.5px]">
              <span className="rounded-md bg-[#7c3aed]/10 px-2 py-1 text-[11px] font-bold text-[#7c3aed] capitalize">
                {order.payment}
              </span>
              <span className="rounded-md bg-amber-500/10 px-2 py-1 text-[11px] font-bold capitalize text-amber-700">
                {twoPart ? "Adelanto" : "Pago"} {PAYMENT_STATUS_LABEL[order.paymentStatus]}
              </span>
            </p>
            {twoPart ? (
              <dl className="mt-3 space-y-1 text-[12px]">
                <div className="flex justify-between"><dt className="text-[#66736a]">Adelanto (50 %)</dt><dd className="font-bold">{formatPEN(firstCharge)} · {PAYMENT_STATUS_LABEL[order.paymentStatus]}</dd></div>
                <div className="flex justify-between"><dt className="text-[#66736a]">Saldo contra entrega</dt><dd className="font-bold">{formatPEN(balance)} · {order.balanceStatus === "confirmado" ? "Pagado" : "Pendiente"}</dd></div>
              </dl>
            ) : null}
            {order.paymentReference ? <p className="mt-2 text-[12px] text-[#66736a]">Referencia: {order.paymentReference}</p> : null}
            {order.sourcingStatus === "confirmado" && order.status === "pendiente" && order.paymentStatus === "pendiente" ? (
              order.payment === "tarjeta" ? (
                order.cardAttemptStatus || submittedCharge ? (
                  <p className="mt-3 text-[12px] text-amber-800">Si el pago no aparece confirmado, no vuelvas a pagar. Contacta a AlpaRed para verificarlo.</p>
                ) : <button disabled={paying} onClick={() => void payCard(order)} className="mt-3 w-full rounded-lg bg-primary px-3 py-2 text-sm font-bold text-white disabled:opacity-50">{paying ? "Procesando…" : `Pagar ${twoPart ? "adelanto" : ""} ${formatPEN(firstCharge)} con tarjeta`}</button>
              ) : (
                <div className="mt-3 space-y-2 text-[12px]">
                  <p>Paga <strong>{formatPEN(firstCharge)}</strong>{twoPart ? " (adelanto del 50 %)" : ""} a {order.payment === "yape" ? <>Yape: <strong>{settings.yapeNumber}</strong> · {settings.yapeHolder}</> : <>la cuenta BCP: <strong>{settings.bcpAccount}</strong></>}</p>
                  <label className="block font-bold">Número de operación
                    <input value={reference} onChange={(event) => setReference(event.target.value)} maxLength={120} className="mt-1 w-full rounded border p-2 font-normal" />
                  </label>
                  <button disabled={paying || !reference.trim()} onClick={() => void sendReference(order)} className="w-full rounded-lg bg-primary px-3 py-2 font-bold text-white disabled:opacity-50">Registrar referencia</button>
                  <p>Verificaremos el pago manualmente.{twoPart ? " El saldo se paga al recibir los animales." : ""}</p>
                </div>
              )
            ) : null}
            {paymentMessage ? <p role="status" className="mt-2 text-[12px]">{paymentMessage}</p> : null}

            <p className="mt-2 flex items-center justify-between border-t border-[#eef0ec] pt-2 text-[13px] font-bold">
              Total del pedido
              <span>{formatPEN(order.total)}</span>
            </p>
          </section>

          <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)]" aria-label="Ayuda">
            <h2 className="text-[13px] font-bold">¿Necesitas ayuda?</h2>
            <p className="mt-1 text-[12px] text-[#66736a]">
              Si tienes alguna consulta sobre tu pedido, puedes contactarnos por WhatsApp, correo o teléfono.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <a
                href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-center text-[12px] font-bold text-white hover:bg-primary-hover"
              >
                <WhatsappIcon size={14} />
                WhatsApp
              </a>
              <a
                href={`mailto:${content.contactEmail || settings.email}`}
                className="rounded-lg border border-primary/30 px-3 py-2 text-center text-[12px] font-bold text-primary hover:bg-primary hover:text-white dark:text-[#78c895]"
              >
                Enviar correo
              </a>
            </div>
            <Link href="/mi-cuenta/pedidos" className="mt-3 flex items-center justify-center gap-1.5 text-[12.5px] font-semibold text-primary hover:underline dark:text-[#78c895]">
              Volver a mis pedidos
              <ArrowRight size={14} />
            </Link>
          </section>
        </div>
      </div>
    </AccountShell>
  );
}
