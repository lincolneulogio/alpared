"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";

import { AdminCard, type AdminBase } from "@/components/admin";
import { formatPEN } from "@/lib/currency";
import { api, readApiError } from "@/lib/http";

type SourcingLine = {
  id: string;
  productId: string;
  productName: string;
  variantName: string;
  quantity: number;
  supplierName: string | null;
  supplierUnitCostCents: number | null;
  supplierPurchasedAt: string | null;
};

type Sourcing = {
  sourcingStatus: "pendiente" | "confirmado" | null;
  paymentStatus: string;
  lines: SourcingLine[];
  defaults: { productId: string; supplierId: string | null; costPriceCents: number | null }[];
  suppliers: { id: string; name: string }[];
};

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

function costToCents(value: string): number | null {
  const amount = Number(value.replace(",", "."));
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return Math.round(amount * 100);
}

export function AbastecimientoPedido({ orderId, base }: { orderId: string; base: AdminBase }) {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin", "order-sourcing", orderId],
    queryFn: () => api.get(`admin/orders/${encodeURIComponent(orderId)}/sourcing`, { cache: "no-store" }).json<Sourcing>(),
  });

  if (isLoading) return <AdminCard title="Abastecimiento"><p>Cargando…</p></AdminCard>;
  if (isError || !data) return <AdminCard title="Abastecimiento"><p role="alert">No se pudo cargar el abastecimiento. <button className="underline" onClick={() => void refetch()}>Reintentar</button></p></AdminCard>;
  if (data.sourcingStatus === null) return null;

  const onChanged = async () => {
    await Promise.all([
      refetch(),
      queryClient.invalidateQueries({ queryKey: ["account"] }),
    ]);
  };

  return data.sourcingStatus === "pendiente"
    ? <ConfirmSourcingForm key={data.lines.map((line) => line.id).join()} orderId={orderId} base={base} data={data} onConfirmed={onChanged} />
    : <SupplierPurchases orderId={orderId} data={data} onChanged={onChanged} />;
}

function ConfirmSourcingForm({ orderId, base, data, onConfirmed }: { orderId: string; base: AdminBase; data: Sourcing; onConfirmed: () => Promise<void> }) {
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() => initialDrafts(data));
  const [verified, setVerified] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const update = (itemId: string, patch: Partial<Draft>) =>
    setDrafts((current) => ({ ...current, [itemId]: { ...current[itemId], ...patch } }));
  const complete = data.lines.length > 0 && data.lines.every((line) => drafts[line.id]?.supplierId && costToCents(drafts[line.id]?.cost ?? "") !== null);

  async function submit() {
    setSaving(true); setError("");
    try {
      await api.post(`admin/orders/${encodeURIComponent(orderId)}/sourcing`, {
        json: {
          lines: data.lines.map((line) => ({
            itemId: line.id,
            supplierId: drafts[line.id].supplierId,
            unitCostCents: costToCents(drafts[line.id].cost),
          })),
        },
      });
      await onConfirmed();
    } catch (cause) {
      setError(await readApiError(cause, "No se pudo confirmar la solicitud."));
    } finally { setSaving(false); }
  }

  return (
    <AdminCard title="Abastecimiento con proveedores">
      {error ? <p role="alert" className="mb-3 rounded bg-red-50 p-2 text-sm text-red-700">{error}</p> : null}
      <p className="mb-3 text-sm text-muted-foreground">Confirma con cada proveedor la cantidad, variante, costo y entrega. El proveedor y el costo se proponen desde la ficha del catálogo; ajústalos si el proveedor acordó otro.</p>
      {data.suppliers.length === 0 ? (
        <p className="mb-3 text-sm">No hay proveedores activos. Regístralos en <Link href={`${base}/proveedores`} className="underline">Proveedores</Link>.</p>
      ) : null}
      <ul className="space-y-4">
        {data.lines.map((line) => (
          <li key={line.id} className="text-sm">
            <p className="font-bold">{line.productName}{line.variantName ? ` · ${line.variantName}` : ""} · {line.quantity} unidades</p>
            <div className="mt-1 grid gap-2 sm:grid-cols-[1fr_10rem]">
              <label className="block">
                <span className="sr-only">Proveedor</span>
                <select value={drafts[line.id]?.supplierId ?? ""} onChange={(event) => update(line.id, { supplierId: event.target.value })} className="w-full rounded border p-2 dark:bg-input">
                  <option value="">Selecciona un proveedor</option>
                  {data.suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="sr-only">Costo unitario (S/)</span>
                <input inputMode="decimal" placeholder="Costo unitario S/" value={drafts[line.id]?.cost ?? ""} onChange={(event) => update(line.id, { cost: event.target.value })} className="w-full rounded border p-2 dark:bg-input" />
              </label>
            </div>
          </li>
        ))}
      </ul>
      <label className="mt-4 flex gap-2 text-sm"><input type="checkbox" checked={verified} onChange={(event) => setVerified(event.target.checked)} /> Confirmé con los proveedores cada línea y acepto el total del pedido sin cambios.</label>
      <button type="button" disabled={saving || !verified || !complete} onClick={() => void submit()} className="mt-3 rounded bg-primary px-4 py-2 text-sm font-bold text-white disabled:opacity-50">Confirmar disponibilidad y total</button>
    </AdminCard>
  );
}

function SupplierPurchases({ orderId, data, onChanged }: { orderId: string; data: Sourcing; onChanged: () => Promise<void> }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function markPurchased(itemId: string) {
    setSaving(true); setError("");
    try {
      await api.patch(`admin/orders/${encodeURIComponent(orderId)}/sourcing`, { json: { itemId } });
      await onChanged();
    } catch (cause) {
      setError(await readApiError(cause, "No se pudo registrar la compra al proveedor."));
    } finally { setSaving(false); }
  }

  return (
    <AdminCard title="Abastecimiento con proveedores">
      {error ? <p role="alert" className="mb-3 rounded bg-red-50 p-2 text-sm text-red-700">{error}</p> : null}
      <ul className="space-y-3">
        {data.lines.map((line) => (
          <li key={line.id} className="text-sm">
            <p className="font-bold">{line.productName}{line.variantName ? ` · ${line.variantName}` : ""} · {line.quantity}</p>
            <p>{line.supplierName} · Costo acordado: {line.supplierUnitCostCents === null ? "No registrado" : formatPEN(line.supplierUnitCostCents / 100)} por unidad</p>
            {line.supplierPurchasedAt ? <p>Compra registrada: {new Date(line.supplierPurchasedAt).toLocaleString("es-PE")}</p> : data.paymentStatus === "confirmado" ? (
              <button disabled={saving} onClick={() => void markPurchased(line.id)} className="mt-1 rounded border px-3 py-1 font-bold disabled:opacity-50">Registrar compra al proveedor</button>
            ) : <p className="text-muted-foreground">Compra pendiente: espera la confirmación del pago.</p>}
          </li>
        ))}
      </ul>
    </AdminCard>
  );
}
