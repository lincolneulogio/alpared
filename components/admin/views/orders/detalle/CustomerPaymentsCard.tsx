"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ADMIN_ORDERS_KEY } from "../useAdminOrders";
import Link from "next/link";

import { AdminCard } from "@/components/admin";
import { adminHref } from "@/lib/admin/navigation";
import { formatPEN } from "@/lib/currency";
import { api, readApiError } from "@/lib/http";
import type { AccountOrder } from "@/lib/store/account-store";
import { solesInputToCents } from "../abastecimiento/types";
import { RevertBalanceForm } from "./RevertBalanceForm";
import { PaymentReceiptLink } from "../pagos/PaymentReceiptLink";

type BalanceMethod = "efectivo" | "yape" | "transferencia" | "tarjeta";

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
  const twoPart = order.deposit != null;
  const deposit = order.deposit ?? order.total;
  const balance = twoPart ? Math.round((order.total - deposit) * 100) / 100 : 0;
  const inDelivery = order.status === "en-camino" || order.status === "entregado"
    || order.shipmentStatus === "en-ruta" || order.shipmentStatus === "entregado";
  const canRegisterBalance = twoPart && order.paymentStatus === "confirmado" && order.balanceStatus !== "confirmado"
    && order.status !== "cancelado";
  const logisticsCents = solesInputToCents(logistics, { allowZero: true });

  const delivered = order.status === "entregado" || order.shipmentStatus === "entregado";
  const revertBlockedReason = delivered
    ? "El pedido ya está entregado: el saldo no se puede revertir."
    : order.lines.some((line) => line.supplierBalancePaidAt)
      ? "Ya pagaste el saldo a un productor con este cobro: no se puede revertir."
      : null;

  async function save(json: object, success: string): Promise<boolean> {
    setSaving(true); setMessage(null);
    try {
      await api.patch("admin/orders", { json: { id: order.id, ...json } });
      await queryClient.invalidateQueries({ queryKey: ADMIN_ORDERS_KEY });
      setMessage({ ok: true, text: success });
      setReference("");
      return true;
    } catch (cause) {
      setMessage({ ok: false, text: await readApiError(cause, "No se pudo guardar.") });
      return false;
    } finally { setSaving(false); }
  }

  return (
    <AdminCard title={twoPart ? "Cobro al cliente (50 % + 50 %)" : "Cobro al cliente"}>
      <dl className="space-y-1.5 text-[13px]">
        <Row label={twoPart ? "Adelanto (50 %)" : "Pago total"} value={`${formatPEN(deposit)} · ${DEPOSIT_LABEL[order.paymentStatus]}`} />
        {order.paymentReference ? <Row label="Referencia" value={order.paymentReference} /> : null}
        {order.hasPaymentReceipt ? <Row label="Captura del cliente" value={<PaymentReceiptLink orderId={order.id} />} /> : null}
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
          <p className="text-[#66736a] dark:text-gray-300">
            Confirma cómo pagó el cliente y registra el monto recibido. El saldo pendiente es {formatPEN(balance)}.
          </p>
          {!inDelivery ? <p className="rounded bg-amber-50 p-2 text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">Primero cambia el envío a «En ruta». Luego podrás confirmar el cobro.</p> : null}
          <label className="block font-semibold">¿Cómo pagó el cliente?
            <select value={method} onChange={(event) => setMethod(event.target.value as BalanceMethod)} className="mt-1 w-full rounded border p-2 font-normal dark:bg-input">
              <option value="efectivo">Efectivo</option>
              <option value="yape">Yape</option>
              <option value="transferencia">Transferencia bancaria</option>
              <option value="tarjeta">Tarjeta (POS)</option>
            </select>
          </label>
          <div className="grid gap-2 sm:grid-cols-[9rem_1fr]">
            <div className="rounded border border-[#eef0ec] p-2 dark:border-border">
              <span className="block text-[11px] text-[#66736a] dark:text-gray-300">Monto que debes recibir</span>
              <strong>{formatPEN(balance)}</strong>
            </div>
            <label className="block font-semibold">{method === "efectivo" ? "Constancia (opcional)" : "Código de operación o recibo"}
              <input maxLength={120} value={reference} onChange={(event) => setReference(event.target.value)} placeholder={method === "efectivo" ? "Ej. Recibo interno o nombre de quien recibió" : method === "tarjeta" ? "N.º de operación del POS" : "N.º de operación del pago"} className="mt-1 w-full rounded border p-2 font-normal dark:bg-input" />
            </label>
          </div>
          {method === "tarjeta" ? <p className="text-[11.5px] text-[#66736a] dark:text-gray-300">Cobra con tu POS y anota su operación. Este formulario solo registra el cobro; no vuelve a cobrar la tarjeta.</p> : null}
          <button type="submit" disabled={saving || !inDelivery || (method !== "efectivo" && !reference.trim())} className="rounded bg-primary px-3 py-2 font-bold text-white disabled:opacity-50">{saving ? "Guardando…" : `Confirmar cobro de ${formatPEN(balance)}`}</button>
        </form>
      ) : null}

      {twoPart && order.balanceStatus === "confirmado" ? (
        <RevertBalanceForm
          blockedReason={revertBlockedReason}
          saving={saving}
          onRevert={(reason) => save({ balanceRevert: { reason } }, "Saldo revertido. Vuelve a registrarlo cuando recibas el pago.")}
        />
      ) : null}

      {order.sourcingStatus === "confirmado" && delivered ? (
        <p className="mt-3 border-t border-[#eef0ec] pt-3 text-[12.5px] dark:border-border">
          <span className="font-bold">Flete y SENASA reales:</span>{" "}
          {order.logisticsCost == null ? "Sin registrar" : formatPEN(order.logisticsCost)}
          <span className="block text-[11.5px] text-[#66736a] dark:text-gray-300">El pedido está entregado: el flete ya no se puede editar.</span>
        </p>
      ) : null}
      {order.sourcingStatus === "confirmado" && !delivered ? (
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
