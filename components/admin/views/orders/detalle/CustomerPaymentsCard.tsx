"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";

import { AdminCard } from "@/components/admin";
import { adminHref } from "@/lib/admin/navigation";
import { formatPEN } from "@/lib/currency";
import { api, readApiError } from "@/lib/http";
import type { AccountOrder } from "@/lib/store/account-store";
import { solesInputToCents } from "../abastecimiento/types";

type BalanceMethod = "efectivo" | "yape" | "transferencia";

const DEPOSIT_LABEL: Record<AccountOrder["paymentStatus"], string> = {
  pendiente: "Pendiente",
  confirmado: "Confirmado",
  rechazado: "Rechazado",
  reembolso: "Reembolsado",
};

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="flex justify-between gap-2"><dt className="text-[#66736a] dark:text-gray-300">{label}</dt><dd className="text-right font-semibold">{value}</dd></div>;
}

/** Cobro en dos partes al cliente y costo logístico real del pedido. */
export function CustomerPaymentsCard({ order }: { order: AccountOrder }) {
  const queryClient = useQueryClient();
  const [method, setMethod] = useState<BalanceMethod>("efectivo");
  const [reference, setReference] = useState("");
  const [logistics, setLogistics] = useState(order.logisticsCost == null ? "" : order.logisticsCost.toFixed(2));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const twoPart = order.deposit != null && Boolean(order.sourcingStatus);
  const deposit = order.deposit ?? order.total;
  const balance = twoPart ? Math.round((order.total - deposit) * 100) / 100 : 0;
  const inDelivery = order.status === "en-camino" || order.status === "entregado"
    || order.shipmentStatus === "en-ruta" || order.shipmentStatus === "entregado";
  const canRegisterBalance = twoPart && order.paymentStatus === "confirmado" && order.balanceStatus !== "confirmado"
    && order.status !== "cancelado";
  const logisticsCents = solesInputToCents(logistics, { allowZero: true });

  async function save(json: object, success: string) {
    setSaving(true); setMessage(null);
    try {
      await api.patch("admin/orders", { json: { id: order.id, ...json } });
      await queryClient.invalidateQueries({ queryKey: ["account"] });
      setMessage({ ok: true, text: success });
      setReference("");
    } catch (cause) {
      setMessage({ ok: false, text: await readApiError(cause, "No se pudo guardar.") });
    } finally { setSaving(false); }
  }

  return (
    <AdminCard title={twoPart ? "Cobro al cliente (50 % + 50 %)" : "Cobro al cliente"}>
      <dl className="space-y-1.5 text-[13px]">
        <Row label={twoPart ? "Adelanto (50 %)" : "Pago total"} value={`${formatPEN(deposit)} · ${DEPOSIT_LABEL[order.paymentStatus]}`} />
        {order.paymentReference ? <Row label="Referencia" value={order.paymentReference} /> : null}
        {twoPart ? <Row label="Saldo contra entrega" value={`${formatPEN(balance)} · ${order.balanceStatus === "confirmado" ? "Cobrado" : "Pendiente"}`} /> : null}
        {order.balanceReference ? <Row label="Cobro del saldo" value={order.balanceReference} /> : null}
      </dl>
      {order.paymentStatus === "pendiente" && order.paymentReference ? (
        <p className="mt-2 text-[12px]">Verifica el adelanto en <Link href={adminHref("/pagos")} className="font-bold text-primary underline">Pagos</Link>.</p>
      ) : null}

      {canRegisterBalance ? (
        <form noValidate className="mt-3 space-y-2 border-t border-[#eef0ec] pt-3 text-[12.5px] dark:border-border" onSubmit={(event) => {
          event.preventDefault();
          void save({ balance: { method, reference: reference.trim() } }, "Saldo registrado. Ya puedes pagar el saldo a los productores.");
        }}>
          <p className="font-bold">Registrar saldo contra entrega</p>
          {!inDelivery ? <p className="text-[#66736a] dark:text-gray-300">Se habilita cuando el envío esté en ruta.</p> : null}
          <div className="grid gap-2 sm:grid-cols-[9rem_1fr]">
            <label><span className="sr-only">Medio de cobro</span>
              <select value={method} onChange={(event) => setMethod(event.target.value as BalanceMethod)} className="w-full rounded border p-2 dark:bg-input">
                <option value="efectivo">Efectivo</option>
                <option value="yape">Yape</option>
                <option value="transferencia">Transferencia</option>
              </select>
            </label>
            <label><span className="sr-only">Referencia o recibo</span>
              <input maxLength={120} value={reference} onChange={(event) => setReference(event.target.value)} placeholder="N.º de operación o recibo" className="w-full rounded border p-2 dark:bg-input" />
            </label>
          </div>
          <button type="submit" disabled={saving || !inDelivery || !reference.trim()} className="rounded bg-primary px-3 py-2 font-bold text-white disabled:opacity-50">Registrar saldo</button>
        </form>
      ) : null}

      {order.sourcingStatus === "confirmado" ? (
        <form noValidate className="mt-3 space-y-2 border-t border-[#eef0ec] pt-3 text-[12.5px] dark:border-border" onSubmit={(event) => {
          event.preventDefault();
          void save({ logisticsCostCents: logisticsCents }, "Costo de flete y SENASA actualizado.");
        }}>
          <label className="block font-bold">Flete y SENASA reales (S/)
            <input inputMode="decimal" value={logistics} onChange={(event) => setLogistics(event.target.value)} aria-invalid={logistics !== "" && logisticsCents === null} className="mt-1 w-full rounded border p-2 font-normal dark:bg-input" />
          </label>
          <button type="submit" disabled={saving || logisticsCents === null} className="rounded border px-3 py-1.5 font-bold disabled:opacity-50">Guardar costo logístico</button>
        </form>
      ) : null}
      {message ? <p role={message.ok ? "status" : "alert"} className={`mt-2 text-[12px] ${message.ok ? "text-primary" : "text-red-700"}`}>{message.text}</p> : null}
    </AdminCard>
  );
}
