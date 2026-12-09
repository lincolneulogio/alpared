"use client";

import { useState } from "react";

import { AdminCard } from "@/components/admin";
import { formatPEN } from "@/lib/currency";
import { api, readApiError } from "@/lib/http";
import { supplierPaymentSplit } from "@/lib/orders/payment-plan";
import { sourcingUrl, type Sourcing, type SourcingLine } from "./types";

type Kind = "advance" | "balance";

function paidLabel(date: string | null): string | null {
  return date ? `Pagado el ${new Date(date).toLocaleDateString("es-PE")}` : null;
}

/** Pagos al productor en dos partes: anticipo tras el adelanto y saldo tras el cobro final. */
export function SupplierPaymentsCard({ orderId, data, onChanged }: { orderId: string; data: Sourcing; onChanged: () => Promise<void> }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const twoPart = data.depositCents !== null;
  const depositPaid = data.paymentStatus === "confirmado";
  const balanceCollected = !twoPart || data.balanceStatus === "confirmado";

  async function register(itemId: string, kind: Kind) {
    setSaving(true); setError("");
    try {
      await api.patch(sourcingUrl(orderId), { json: { itemId, kind } });
      await onChanged();
    } catch (cause) {
      setError(await readApiError(cause, "No se pudo registrar el pago al productor."));
    } finally { setSaving(false); }
  }

  function renderStep(line: SourcingLine, kind: Kind, amountCents: number) {
    const paidAt = kind === "advance" ? line.supplierPurchasedAt : line.supplierBalancePaidAt;
    const label = !twoPart ? "Pago al productor" : kind === "advance" ? "Anticipo (50 %)" : "Saldo (50 %)";
    const blocker = kind === "advance"
      ? !depositPaid ? "Espera el adelanto del cliente." : null
      : !line.supplierPurchasedAt ? "Primero el anticipo." : !balanceCollected ? "Espera el saldo del cliente." : null;
    return (
      <div key={kind} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#eef0ec] px-3 py-2 dark:border-border">
        <span><strong>{label}:</strong> {formatPEN(amountCents / 100)}</span>
        {paidAt ? <span className="text-primary dark:text-[#a6d7b2]">{paidLabel(paidAt)}</span>
          : blocker ? <span className="text-[#66736a] dark:text-gray-300">{blocker}</span>
            : <button type="button" disabled={saving} onClick={() => void register(line.id, kind)} className="rounded border px-3 py-1 font-bold disabled:opacity-50">Registrar pago</button>}
      </div>
    );
  }

  return (
    <AdminCard title="Pagos a productores">
      {error ? <p role="alert" className="mb-3 rounded bg-red-50 p-2 text-sm text-red-700">{error}</p> : null}
      <p className="mb-3 text-[12.5px] text-[#66736a] dark:text-gray-300">
        {twoPart
          ? "Paga el anticipo al productor con el adelanto del cliente y el saldo después de cobrar el saldo contra entrega."
          : "Pedido antiguo: la compra al productor se registra en un solo pago."}
      </p>
      <ul className="space-y-4 text-sm">
        {data.lines.map((line) => {
          const cost = line.supplierUnitCostCents;
          const split = cost === null ? null : supplierPaymentSplit(cost, line.quantity);
          return (
            <li key={line.id} className="space-y-1.5">
              <p className="font-bold">{line.productName}{line.variantName ? ` · ${line.variantName}` : ""} · {line.quantity} animales</p>
              <p className="text-[12.5px]">{line.supplierName} · {cost === null ? "Costo no registrado" : `${formatPEN(cost / 100)} por animal · total ${formatPEN((cost * line.quantity) / 100)}`}</p>
              {split ? (
                twoPart
                  ? [renderStep(line, "advance", split.firstCents), renderStep(line, "balance", split.secondCents)]
                  : renderStep(line, "advance", split.firstCents + split.secondCents)
              ) : null}
            </li>
          );
        })}
      </ul>
    </AdminCard>
  );
}
