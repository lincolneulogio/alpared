"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";

import { AdminCard, GhostButton, PrimaryButton, adminInput } from "@/components/admin";
import { centsFromSoles, formatPENCents } from "@/lib/currency";

export interface ProductVariantRow {
  id: string;
  sku: string;
  name: string;
  priceCents: number | null;
  stock: number;
  isActive: boolean;
}

interface VariantDraft {
  sku: string;
  name: string;
  price: string;
  stock: string;
}

const EMPTY_DRAFT: VariantDraft = { sku: "", name: "", price: "", stock: "0" };

function draftError(draft: VariantDraft): string | null {
  if (!draft.sku.trim() || !draft.name.trim()) return "El código y el nombre son obligatorios.";
  const price = Number(draft.price);
  if (!Number.isFinite(price) || price <= 0) return "El precio en soles debe ser mayor que cero.";
  const stock = Number(draft.stock);
  if (!Number.isInteger(stock) || stock < 0 || stock > 100_000) return "El stock inicial debe ser un entero entre 0 y 100000.";
  return null;
}

async function readError(response: Response, fallback: string): Promise<string> {
  const body: unknown = await response.json().catch(() => null);
  if (typeof body === "object" && body !== null && "error" in body && typeof body.error === "string") return body.error;
  return fallback;
}

export function ProductVariantsPanel({
  productId,
  base,
  onSellableChange,
}: {
  productId: string;
  base: "/panel" | "/staff" | "/superadmin";
  onSellableChange: (stock: number | null) => void;
}) {
  const [variants, setVariants] = useState<ProductVariantRow[]>([]);
  const [draft, setDraft] = useState<VariantDraft>(EMPTY_DRAFT);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const onSellableChangeRef = useRef(onSellableChange);
  onSellableChangeRef.current = onSellableChange;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/admin/catalog/products/${encodeURIComponent(productId)}/variants`, { cache: "no-store" });
      if (!response.ok) throw new Error(await readError(response, "No se pudieron cargar las variantes"));
      const rows: ProductVariantRow[] = await response.json();
      setVariants(rows);
      const active = rows.filter((variant) => variant.isActive);
      onSellableChangeRef.current(active.length > 0 ? active.reduce((total, variant) => total + variant.stock, 0) : null);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudieron cargar las variantes");
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function createVariant(event: FormEvent) {
    event.preventDefault();
    const invalid = draftError(draft);
    if (invalid) {
      setError(invalid);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/catalog/products/${encodeURIComponent(productId)}/variants`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          sku: draft.sku.trim(),
          name: draft.name.trim(),
          priceCents: centsFromSoles(Number(draft.price)),
          stock: Number(draft.stock),
        }),
      });
      if (!response.ok) throw new Error(await readError(response, "No se pudo crear la variante"));
      setDraft(EMPTY_DRAFT);
      toast.success("Variante creada");
      await load();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "No se pudo crear la variante";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  async function setActive(variant: ProductVariantRow, isActive: boolean) {
    setBusy(true);
    setError("");
    try {
      const response = isActive
        ? await fetch(`/api/admin/catalog/products/${encodeURIComponent(productId)}/variants`, {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ variantId: variant.id, isActive: true }),
          })
        : await fetch(`/api/admin/catalog/products/${encodeURIComponent(productId)}/variants?variantId=${encodeURIComponent(variant.id)}`, {
            method: "DELETE",
          });
      if (!response.ok) throw new Error(await readError(response, "No se pudo actualizar la variante"));
      toast.success(isActive ? "Variante activada" : "Variante desactivada");
      await load();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "No se pudo actualizar la variante";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminCard title={`Variantes (${variants.length})`}>
      <p className="mb-4 text-[12.5px] text-[#66736a] dark:text-muted-foreground">
        Si hay variantes activas, la tienda vende y descuenta ese stock. El precio se escribe en soles.
        Los ajustes posteriores se hacen en <Link href={`${base}/inventario`} className="font-bold text-primary hover:underline">Inventario</Link>.
      </p>
      {error ? <p role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{error}</p> : null}
      <form onSubmit={(event) => void createVariant(event)} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <label className="block text-[12.5px] font-bold">Código
          <input required maxLength={64} value={draft.sku} onChange={(event) => setDraft({ ...draft, sku: event.target.value })} className={`${adminInput} mt-1.5 font-normal`} />
        </label>
        <label className="block text-[12.5px] font-bold">Nombre
          <input required maxLength={120} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className={`${adminInput} mt-1.5 font-normal`} />
        </label>
        <label className="block text-[12.5px] font-bold">Precio (S/)
          <input required type="number" min="0.01" step="0.01" value={draft.price} onChange={(event) => setDraft({ ...draft, price: event.target.value })} className={`${adminInput} mt-1.5 font-normal`} />
        </label>
        <label className="block text-[12.5px] font-bold">Stock inicial
          <input required type="number" min={0} max={100_000} step={1} value={draft.stock} onChange={(event) => setDraft({ ...draft, stock: event.target.value })} className={`${adminInput} mt-1.5 font-normal`} />
        </label>
        <div className="flex items-end">
          <PrimaryButton type="submit" disabled={busy} className="w-full">{busy ? "Guardando…" : "Agregar variante"}</PrimaryButton>
        </div>
      </form>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-[12.5px]">
          <thead>
            <tr className="text-[#66736a] dark:text-muted-foreground">
              {["Variante", "Código", "Precio", "Stock", "Estado", ""].map((label) => (
                <th key={label || "acciones"} scope="col" className="bg-[#faf8f1] px-3 py-2.5 font-semibold dark:bg-muted">{label}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eef0ec] dark:divide-border">
            {variants.map((variant) => (
              <tr key={variant.id} className={variant.isActive ? "" : "opacity-60"}>
                <td className="px-3 py-2.5 font-bold">{variant.name}</td>
                <td className="px-3 py-2.5">{variant.sku}</td>
                <td className="px-3 py-2.5">{variant.priceCents === null ? "—" : formatPENCents(variant.priceCents)}</td>
                <td className="px-3 py-2.5 font-bold">{variant.stock}</td>
                <td className="px-3 py-2.5">{variant.isActive ? "Activa" : "Inactiva"}</td>
                <td className="px-3 py-2.5 text-right">
                  <GhostButton className="px-3 py-1.5 text-[12px]" disabled={busy} onClick={() => void setActive(variant, !variant.isActive)}>
                    {variant.isActive ? "Desactivar" : "Activar"}
                  </GhostButton>
                </td>
              </tr>
            ))}
            {loading ? <tr><td colSpan={6} className="px-3 py-6 text-center text-[#66736a]">Cargando variantes…</td></tr> : null}
            {!loading && variants.length === 0 ? <tr><td colSpan={6} className="px-3 py-6 text-center text-[#66736a]">Este artículo todavía no tiene variantes. La tienda usa su stock general.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </AdminCard>
  );
}
