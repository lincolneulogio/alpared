"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ADMIN_ORDERS_KEY } from "./orders/useAdminOrders";
import Link from "next/link";

import { AdminCard } from "@/components/admin";
import { adminHref } from "@/lib/admin/navigation";
import { formatPEN } from "@/lib/currency";
import { api, readApiError } from "@/lib/http";
import { supplierPaymentSplit } from "@/lib/orders/payment-plan";
import { SupplierPaymentsCard } from "./orders/abastecimiento/SupplierPaymentsCard";
import { solesInputToCents, sourcingUrl, type Sourcing } from "./orders/abastecimiento/types";

type Draft = { supplierId: string; cost: string };

function initialDrafts(data: Sourcing): Record<string, Draft> {
  const byProduct = new Map(data.defaults.map((item) => [item.productId, item]));
  const activeIds = new Set(data.suppliers.map((supplier) => supplier.id));
  return Object.fromEntries(data.lines.map((line) => {
    const fallback = byProduct.get(line.productId);
    const supplierId = fallback?.supplierId && activeIds.has(fallback.supplierId) ? fallback.supplierId : "";
    const cost = fallback?.costPriceCents ? (fallback.costPriceCents / 100).toFixed(2) : "";
    return [line.id, { supplierId, cost }];
  }));
}

export function AbastecimientoPedido({ orderId }: { orderId: string }) {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin", "order-sourcing", orderId],
    queryFn: () => api.get(sourcingUrl(orderId), { cache: "no-store" }).json<Sourcing>(),
  });

  if (isLoading) return <AdminCard title="Abastecimiento"><p>Cargando…</p></AdminCard>;
  if (isError || !data) return <AdminCard title="Abastecimiento"><p role="alert">No se pudo cargar el abastecimiento. <button className="underline" onClick={() => void refetch()}>Reintentar</button></p></AdminCard>;
  if (data.sourcingStatus === null) return null;

  const onChanged = async () => {
    await Promise.all([
      refetch(),
      queryClient.invalidateQueries({ queryKey: ADMIN_ORDERS_KEY }),
    ]);
  };

  return data.sourcingStatus === "pendiente"
    ? <ConfirmSourcingForm key={data.lines.map((line) => line.id).join()} orderId={orderId} data={data} onConfirmed={onChanged} />
    : <SupplierPaymentsCard orderId={orderId} data={data} onChanged={onChanged} />;
}

function ConfirmSourcingForm({ orderId, data, onConfirmed }: { orderId: string; data: Sourcing; onConfirmed: () => Promise<void> }) {
  const animals = data.lines.reduce((sum, line) => sum + line.quantity, 0);
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() => initialDrafts(data));
  const [logistics, setLogistics] = useState(() => ((animals * data.logisticsPerAnimalCents) / 100).toFixed(2));
  const [verified, setVerified] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const update = (itemId: string, patch: Partial<Draft>) =>
    setDrafts((current) => ({ ...current, [itemId]: { ...current[itemId], ...patch } }));
  const costOf = (itemId: string) => solesInputToCents(drafts[itemId]?.cost ?? "");
  const complete = data.lines.length > 0 && data.lines.every((line) => drafts[line.id]?.supplierId && costOf(line.id) !== null);
  const logisticsCents = solesInputToCents(logistics, { allowZero: true });
  const supplierTotal = data.lines.reduce((sum, line) => sum + (costOf(line.id) ?? 0) * line.quantity, 0);
  const supplierAdvanceCents = data.lines.reduce((sum, line) => {
    const cost = costOf(line.id);
    return sum + (cost === null ? 0 : supplierPaymentSplit(cost, line.quantity).firstCents);
  }, 0);
  const customerDepositCents = data.depositCents ?? 0;
  const depositCoversSupplierAdvances = supplierAdvanceCents <= customerDepositCents;
  const contribution = data.totalCents - supplierTotal - (logisticsCents ?? 0);

  async function submit() {
    setSaving(true); setError("");
    try {
      await api.post(sourcingUrl(orderId), {
        json: {
          lines: data.lines.map((line) => ({
            itemId: line.id,
            supplierId: drafts[line.id].supplierId,
            unitCostCents: costOf(line.id),
          })),
          ...(logisticsCents === null ? {} : { logisticsCostCents: logisticsCents }),
        },
      });
      await onConfirmed();
    } catch (cause) {
      setError(await readApiError(cause, "No se pudo confirmar la solicitud."));
    } finally { setSaving(false); }
  }

  return (
    <AdminCard title="Confirmar con los productores">
      {error ? <p role="alert" className="mb-3 rounded bg-red-50 p-2 text-sm text-red-700">{error}</p> : null}
      <p className="mb-3 text-sm text-muted-foreground">Verifica con cada productor que aún tiene los animales, la cantidad y el precio. El productor y el costo se proponen desde la ficha del catálogo; ajústalos si acordaron otro.</p>
      {data.suppliers.length === 0 ? (
        <p className="mb-3 text-sm">No hay productores activos. Regístralos en <Link href={adminHref("/proveedores")} className="underline">Proveedores</Link>.</p>
      ) : null}
      <ul className="space-y-4">
        {data.lines.map((line) => (
          <li key={line.id} className="text-sm">
            <p className="font-bold">{line.productName}{line.variantName ? ` · ${line.variantName}` : ""} · {line.quantity} animales</p>
            <div className="mt-1 grid gap-2 sm:grid-cols-[1fr_10rem]">
              <label className="block">
                <span className="sr-only">Productor</span>
                <select value={drafts[line.id]?.supplierId ?? ""} onChange={(event) => update(line.id, { supplierId: event.target.value })} className="w-full rounded border p-2 dark:bg-input">
                  <option value="">Selecciona un productor</option>
                  {data.suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="sr-only">Precio del productor por animal (S/)</span>
                <input inputMode="decimal" placeholder="Precio por animal S/" value={drafts[line.id]?.cost ?? ""} onChange={(event) => update(line.id, { cost: event.target.value })} className="w-full rounded border p-2 dark:bg-input" />
              </label>
            </div>
          </li>
        ))}
      </ul>
      <label className="mt-4 block text-sm font-bold">
        Flete y SENASA estimados del lote (S/)
        <input inputMode="decimal" value={logistics} onChange={(event) => setLogistics(event.target.value)} aria-invalid={logisticsCents === null} className="mt-1 w-full rounded border p-2 font-normal dark:bg-input sm:w-48" />
        <span className="mt-1 block text-[12px] font-normal text-muted-foreground">Propuesto: {formatPEN(data.logisticsPerAnimalCents / 100)} por animal. Podrás corregirlo con el costo real.</span>
      </label>
      {complete ? (
        <p className={`mt-3 rounded-lg p-2 text-sm ${contribution > 0 ? "bg-primary/5" : "bg-red-50 text-red-700"}`}>
          Venta {formatPEN(data.totalCents / 100)} − productores {formatPEN(supplierTotal / 100)} − flete {formatPEN((logisticsCents ?? 0) / 100)} = <strong>margen de contribución {formatPEN(contribution / 100)}</strong>
        </p>
      ) : null}
      {complete && !depositCoversSupplierAdvances ? (
        <p role="alert" className="mt-2 rounded-lg bg-red-50 p-2 text-sm text-red-700">
          El adelanto del cliente ({formatPEN(customerDepositCents / 100)}) no cubre los anticipos a productores ({formatPEN(supplierAdvanceCents / 100)}). Ajusta el precio de venta o renegocia el costo.
        </p>
      ) : null}
      <label className="mt-4 flex gap-2 text-sm"><input type="checkbox" checked={verified} onChange={(event) => setVerified(event.target.checked)} /> Confirmé con los productores cada línea y acepto el total del pedido sin cambios.</label>
      <button type="button" disabled={saving || !verified || !complete || !depositCoversSupplierAdvances || logisticsCents === null} onClick={() => void submit()} className="mt-3 rounded bg-primary px-4 py-2 text-sm font-bold text-white disabled:opacity-50">Confirmar y habilitar el adelanto</button>
    </AdminCard>
  );
}
