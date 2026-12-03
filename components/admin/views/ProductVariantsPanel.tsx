"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";

import { AdminCard } from "@/components/admin";
import { VariantForm } from "@/components/admin/views/catalog/VariantForm";
import { VariantTable } from "@/components/admin/views/catalog/VariantTable";
import { errorMessage, jsonInit, noStore, requestJson } from "@/lib/admin/client-request";
import { EMPTY_DRAFT, draftError, type ProductVariantRow, type VariantDraft } from "@/components/admin/views/catalog/variants";
import { adminHref } from "@/lib/admin/navigation";
import { centsFromSoles } from "@/lib/currency";

export type { ProductVariantRow } from "@/components/admin/views/catalog/variants";

type ProductVariantsPanelProps = {
  productId: string;
  onSellableChange: (stock: number | null) => void;
};

export function ProductVariantsPanel({ productId, onSellableChange }: ProductVariantsPanelProps) {
  const [variants, setVariants] = useState<ProductVariantRow[]>([]);
  const [draft, setDraft] = useState<VariantDraft>(EMPTY_DRAFT);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const onSellableChangeRef = useRef(onSellableChange);
  onSellableChangeRef.current = onSellableChange;
  const endpoint = `/api/admin/catalog/products/${encodeURIComponent(productId)}/variants`;

  const load = useCallback(async () => {
    setLoading(true);
    const fallback = "No se pudieron cargar las variantes";
    try {
      const rows = await requestJson<ProductVariantRow[]>(endpoint, noStore, fallback);
      setVariants(rows);
      const active = rows.filter((variant) => variant.isActive);
      onSellableChangeRef.current(active.length > 0 ? active.reduce((total, variant) => total + variant.stock, 0) : null);
      setError("");
    } catch (cause) {
      setError(errorMessage(cause, fallback));
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => {
    void load();
  }, [load]);

  /** Ejecuta una mutación con estado busy, aviso de error y recarga posterior. */
  async function mutate(url: string, init: RequestInit, fallback: string, successMessage: string, onDone?: () => void) {
    setBusy(true);
    setError("");
    try {
      await requestJson<unknown>(url, init, fallback);
      onDone?.();
      toast.success(successMessage);
      await load();
    } catch (cause) {
      const message = errorMessage(cause, fallback);
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  async function createVariant(event: FormEvent) {
    event.preventDefault();
    const invalid = draftError(draft);
    if (invalid) {
      setError(invalid);
      return;
    }
    await mutate(
      endpoint,
      jsonInit("POST", {
        sku: draft.sku.trim(),
        name: draft.name.trim(),
        priceCents: centsFromSoles(Number(draft.price)),
        stock: Number(draft.stock),
      }),
      "No se pudo crear la variante",
      "Variante creada",
      () => setDraft(EMPTY_DRAFT),
    );
  }

  async function setActive(variant: ProductVariantRow, isActive: boolean) {
    const init = isActive
      ? jsonInit("PATCH", { variantId: variant.id, isActive: true })
      : { method: "DELETE" };
    const url = isActive ? endpoint : `${endpoint}?variantId=${encodeURIComponent(variant.id)}`;
    await mutate(url, init, "No se pudo actualizar la variante", isActive ? "Variante activada" : "Variante desactivada");
  }

  return (
    <AdminCard title={`Variantes (${variants.length})`}>
      <p className="mb-4 text-[12.5px] text-[#66736a] dark:text-muted-foreground">
        Si hay variantes activas, la tienda vende y descuenta ese stock. El precio se escribe en soles.
        Los ajustes posteriores se hacen en <Link href={adminHref("/inventario")} className="font-bold text-primary hover:underline">Inventario</Link>.
      </p>
      {error ? <p role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{error}</p> : null}
      <VariantForm draft={draft} busy={busy} onChange={setDraft} onSubmit={(event) => void createVariant(event)} />
      <VariantTable variants={variants} loading={loading} busy={busy} onSetActive={(variant, isActive) => void setActive(variant, isActive)} />
    </AdminCard>
  );
}
