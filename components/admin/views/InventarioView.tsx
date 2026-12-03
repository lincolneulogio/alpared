"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HTTPError } from "ky";
import { ChevronDown, Download, Minus, Plus, Save } from "lucide-react";
import { useQueryState, parseAsString } from "nuqs";

import {
  AdminCard,
  AdminModal,
  AdminSearch,
  GhostButton,
  PrimaryButton,
  adminInput,
  useAdmin,
  type AdminBase,
  type StockMovement,
} from "@/components/admin";
import { downloadExcel } from "@/components/admin/excel";
import { api, readApiError } from "@/lib/http";
import { cn } from "@/lib/utils";

type MoveType = "entrada" | "salida" | "ajuste";

interface InventoryVariant {
  id: string;
  name: string;
  sku: string;
  stock: number;
  isActive: boolean;
}

interface InventoryProduct {
  id: string;
  name: string;
  category: string;
  categoryLabel: string;
  stock: number;
  variants: InventoryVariant[];
}

interface InventoryData {
  products: InventoryProduct[];
  onDemandCount: number;
  movements: StockMovement[];
  minStock: number;
}

interface MovementPayload {
  productId: string;
  variantId?: string;
  type: MoveType;
  quantity: number;
  reason: string;
}

interface StockLine {
  key: string;
  productId: string;
  variantId: string | null;
  name: string;
  detail: string | null;
  category: string;
  categoryLabel: string;
  stock: number;
  adjustable: boolean;
}

function linesOf(product: InventoryProduct): StockLine[] {
  if (product.variants.length === 0) {
    return [{
      key: product.id,
      productId: product.id,
      variantId: null,
      name: product.name,
      detail: null,
      category: product.category,
      categoryLabel: product.categoryLabel,
      stock: product.stock,
      adjustable: true,
    }];
  }
  return product.variants.map((variant) => ({
    key: variant.id,
    productId: product.id,
    variantId: variant.id,
    name: product.name,
    detail: `${variant.name} · ${variant.sku}`,
    category: product.category,
    categoryLabel: product.categoryLabel,
    stock: variant.stock,
    adjustable: variant.isActive,
  }));
}

function lineKey(productId: string, variantId: string | null): string {
  return variantId ? `${productId}\u0000${variantId}` : productId;
}

function applyDelta(products: InventoryProduct[], productId: string, variantId: string | null, delta: number): InventoryProduct[] {
  return products.map((product) => {
    if (product.id !== productId) return product;
    if (!variantId) return { ...product, stock: Math.max(0, product.stock + delta) };
    return {
      ...product,
      variants: product.variants.map((variant) => variant.id === variantId
        ? { ...variant, stock: Math.max(0, variant.stock + delta) }
        : variant),
    };
  });
}

export function InventarioView({ base }: { base: AdminBase }) {
  void base;
  const { log } = useAdmin();
  const [products, setProducts] = useState<InventoryProduct[]>([]);
  const [onDemandCount, setOnDemandCount] = useState(0);
  const [minStock, setMinStock] = useState(7);
  const [minStockDraft, setMinStockDraft] = useState("7");
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingThreshold, setSavingThreshold] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const savingRef = useRef(false);
  const pendingRef = useRef<Map<string, number>>(new Map());
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /* ─── nuqs: filtros en URL (?q=&cat=) ──────────────────── */
  const [query, setQuery] = useQueryState("q", parseAsString.withDefault(""));
  const [cat, setCat] = useQueryState("cat", parseAsString.withDefault("todas"));
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState<{ targetKey: string; type: MoveType; qty: number; reason: string }>({
    targetKey: "",
    type: "entrada",
    qty: 1,
    reason: "",
  });

  useEffect(() => {
    let cancelled = false;
    api.get("admin/inventory").json<InventoryData>()
      .then((data) => {
        if (cancelled) return;
        setProducts(data.products.map((product) => ({ ...product, variants: product.variants ?? [] })));
        setOnDemandCount(data.onDemandCount);
        setMovements(data.movements);
        setMinStock(data.minStock);
        setMinStockDraft(String(data.minStock));
        const firstLine = data.products.flatMap((product) => linesOf({ ...product, variants: product.variants ?? [] })).find((line) => line.adjustable);
        setForm((current) => ({ ...current, targetKey: current.targetKey || firstLine?.key || "" }));
      })
      .catch(() => {
        if (!cancelled) setError("No se pudo cargar el inventario.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => () => {
    if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
  }, []);

  const lines = useMemo(() => products.flatMap(linesOf), [products]);
  const categories = useMemo(() => {
    const labels = new Map<string, string>();
    for (const line of lines) labels.set(line.category, line.categoryLabel);
    return [...labels.entries()].sort((left, right) => left[1].localeCompare(right[1], "es"));
  }, [lines]);
  const targets = useMemo(() => lines.filter((line) => line.adjustable), [lines]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return lines.filter((line) => {
      if (cat === "bajo" && !(line.stock <= minStock && line.stock > 0)) return false;
      if (cat === "agotados" && line.stock !== 0) return false;
      if (cat !== "todas" && cat !== "bajo" && cat !== "agotados" && line.category !== cat) return false;
      return !q || `${line.name} ${line.detail ?? ""} ${line.productId}`.toLowerCase().includes(q);
    });
  }, [lines, query, cat, minStock]);

  const exportCSV = () =>
    downloadExcel(
      "inventario",
      ["Artículo", "Variante", "Categoría", "Stock", "Estado"],
      rows.map((line) => [line.name, line.detail ?? "", line.categoryLabel, line.stock, line.stock === 0 ? "Agotado" : line.stock <= minStock ? "Bajo" : "OK"]),
    );

  const minStockChanged = minStockDraft.trim() !== "" && Number(minStockDraft) !== minStock;

  const saveMinStock = async () => {
    const value = Number(minStockDraft);
    if (!Number.isInteger(value) || value < 0 || value > 100_000) {
      setError("El mínimo de stock debe ser un entero entre 0 y 100000.");
      return;
    }
    setSavingThreshold(true);
    setError(null);
    try {
      const result = await api.patch("admin/inventory", { json: { minStock: value } }).json<{ minStock: number }>();
      setMinStock(result.minStock);
      setMinStockDraft(String(result.minStock));
      log(`Actualizó el umbral de stock mínimo a ${result.minStock}`, "Inventario");
    } catch (requestError) {
      if (requestError instanceof HTTPError) {
        setError(await readApiError(requestError, "No se pudo guardar el mínimo de stock."));
      } else {
        setError("No se pudo conectar con el servidor.");
      }
    } finally {
      setSavingThreshold(false);
    }
  };

  const registerMovement = useCallback(async (movement: MovementPayload) => {
    if (savingRef.current) return false;
    savingRef.current = true;
    setSaving(true);
    setError(null);
    try {
      const result = await api.post("admin/inventory", { json: movement }).json<{
        product: InventoryProduct;
        movement: StockMovement;
      }>();
      setProducts((current) => current.map((product) => product.id === result.product.id ? { ...result.product, variants: result.product.variants ?? [] } : product));
      setMovements((current) => [result.movement, ...current].slice(0, 100));
      return true;
    } catch (requestError) {
      if (requestError instanceof HTTPError) {
        setError(await readApiError(requestError, "No se pudo registrar el movimiento."));
      } else {
        setError("No se pudo conectar con el servidor.");
      }
      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }, []);

  const quickAdjust = useCallback((productId: string, variantId: string | null, direction: 1 | -1) => {
    const product = products.find((item) => item.id === productId);
    const line = product ? linesOf(product).find((item) => item.variantId === variantId) : undefined;
    if (!product || !line?.adjustable || savingRef.current || (direction < 0 && line.stock === 0)) return;

    setProducts((current) => applyDelta(current, productId, variantId, direction));
    const key = lineKey(productId, variantId);
    pendingRef.current.set(key, (pendingRef.current.get(key) ?? 0) + direction);

    if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
    flushTimerRef.current = setTimeout(() => {
      flushTimerRef.current = null;
      const flush = async () => {
        if (savingRef.current) {
          flushTimerRef.current = setTimeout(() => {
            flushTimerRef.current = null;
            void flush();
          }, 100);
          return;
        }

        const pending = [...pendingRef.current.entries()];
        pendingRef.current.clear();
        for (const [pendingKey, delta] of pending) {
          if (delta === 0) continue;
          const [pendingProductId, pendingVariantId] = pendingKey.split("\u0000");
          const type: MoveType = delta > 0 ? "entrada" : "salida";
          const saved = await registerMovement({
            productId: pendingProductId ?? "",
            ...(pendingVariantId ? { variantId: pendingVariantId } : {}),
            type,
            quantity: Math.abs(delta),
            reason: "Ajuste rápido",
          });
          if (!saved) {
            setProducts((current) => applyDelta(current, pendingProductId ?? "", pendingVariantId ?? null, -delta));
          }
        }
      };
      void flush();
    }, 800);
  }, [products, registerMovement]);

  const submitMove = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = targets.find((line) => line.key === form.targetKey) ?? lines.find((line) => line.key === form.targetKey);
    if (!target) return;
    const reason = form.reason.trim() || (form.type === "entrada" ? "Entrada registrada" : form.type === "salida" ? "Salida registrada" : "Ajuste");
    const saved = await registerMovement({
      productId: target.productId,
      ...(target.variantId ? { variantId: target.variantId } : {}),
      type: form.type,
      quantity: form.qty,
      reason,
    });
    if (!saved) return;
    const signed = form.type === "salida" ? -form.qty : form.qty;
    log(`Registró ${form.type} de stock (${signed}) en ${target.detail ? `${target.name} · ${target.detail}` : target.name}`, "Inventario");
    setModal(false);
  };

  return (
    <div className="space-y-4">
      {error ? <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-[12.5px] text-red-700">{error}</p> : null}
      <div className="rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-[12.5px] text-[#475467] dark:text-muted-foreground">
        <p>
          <strong className="text-[#17251c] dark:text-foreground">Aquí solo se controlan los artículos «Disponible»</strong>: los que ya compraste y tienes guardados. Su stock se descuenta solo al confirmar el pago de un pedido.
        </p>
        {!loading && onDemandCount > 0 ? (
          <p className="mt-1">
            {onDemandCount === 1 ? "1 artículo es" : `${onDemandCount} artículos son`} «Bajo pedido» y no {onDemandCount === 1 ? "aparece" : "aparecen"} aquí: se compran al proveedor cuando el cliente hace el pedido, así que no llevan stock.
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-white p-4 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]">
        <div className="w-full sm:w-auto sm:min-w-[220px] sm:max-w-sm sm:flex-1">
          <AdminSearch value={query} onChange={setQuery} placeholder="Buscar artículo..." />
        </div>
        <span className="relative w-full sm:w-52">
          <select
            value={cat}
            onChange={(e) => void setCat(e.target.value)}
            aria-label="Filtrar inventario"
            className="w-full appearance-none rounded-lg border border-[#e5e8e3] bg-[#fafafa] px-3 py-2.5 pr-9 text-[12.5px] font-semibold focus:border-primary focus:outline-none dark:border-border dark:bg-input dark:text-foreground dark:[color-scheme:dark]"
          >
            <option value="todas">Todas las categorías</option>
            {categories.map(([slug, label]) => <option key={slug} value={slug}>{label}</option>)}
            <option value="bajo">Próximos a agotarse</option>
            <option value="agotados">Agotados</option>
          </select>
          <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#66736a] dark:text-gray-300" />
        </span>
        <div className="flex items-center gap-2 whitespace-nowrap">
          <label htmlFor="inventory-min-stock" className="text-[12px] font-bold">Stock mín.</label>
          <div className="flex h-10 overflow-hidden rounded-lg border border-[#e5e8e3] bg-[#fafafa] focus-within:border-primary dark:border-border dark:bg-input dark:focus-within:border-ring">
            <input
              id="inventory-min-stock"
              type="number"
              min={0}
              max={100_000}
              step={1}
              value={minStockDraft}
              disabled={loading || savingThreshold}
              onChange={(e) => setMinStockDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && minStockChanged) void saveMinStock(); }}
              className="w-16 bg-transparent px-3 text-[13px] focus:outline-none disabled:opacity-60 dark:text-foreground dark:[color-scheme:dark]"
            />
            <button
              type="button"
              onClick={() => void saveMinStock()}
              disabled={!minStockChanged || loading || savingThreshold}
              title={minStockChanged ? "Guardar stock mínimo" : "Cambia el valor para guardar"}
              className={cn(
                "inline-flex items-center gap-1.5 border-l px-3 text-[12px] font-bold transition-colors",
                minStockChanged
                  ? "border-primary bg-primary text-white hover:bg-primary-hover"
                  : "cursor-default border-[#e5e8e3] text-[#929b94] dark:border-border dark:text-muted-foreground",
              )}
            >
              <Save size={13} /> {savingThreshold ? "Guardando…" : "Guardar"}
            </button>
          </div>
        </div>
        <div className="flex gap-2 sm:ml-auto">
          <GhostButton className="h-10 px-3 py-0 text-[12px]" onClick={exportCSV}>
            <Download size={13} /> Excel
          </GhostButton>
          <PrimaryButton className="h-10 px-3 py-0 text-[12px]" onClick={() => setModal(true)}>
            <Plus size={14} /> Movimiento
          </PrimaryButton>
        </div>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_340px]">
        <AdminCard title={`Existencias (${rows.length})`}>
  <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-[12.5px]">
              <thead>
                <tr className="text-[#66736a] dark:text-gray-300">
                  {["Artículo", "Variante", "Categoría", "Stock", "Estado"].map((h, i) => (
                    <th key={h} scope="col" className={cn("bg-[#faf8f1] px-3 py-2.5 font-semibold dark:bg-muted", i === 0 && "first:rounded-l-lg", i === 4 && "last:rounded-r-lg")}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef0ec] dark:divide-border">
                {rows.map((line) => {
                  const state = !line.adjustable ? "Inactiva" : line.stock === 0 ? "Agotado" : line.stock <= minStock ? "Bajo" : "OK";
                  const label = line.detail ? `${line.name}, ${line.detail}` : line.name;
                  return (
                    <tr key={line.key} className={line.adjustable ? "" : "opacity-60"}>
                      <td className="px-3 py-2.5 font-bold">{line.name}</td>
                      <td className="px-3 py-2.5 text-[#475467] dark:text-gray-300">{line.detail ?? "—"}</td>
                      <td className="px-3 py-2.5 text-[#475467] dark:text-gray-300">{line.categoryLabel}</td>
                      <td className="px-3 py-2.5">
                        <span className="inline-flex items-center gap-1">
                          <button type="button" aria-label={`Reducir stock de ${label}`} disabled={!line.adjustable || line.stock === 0 || loading || saving} onClick={() => quickAdjust(line.productId, line.variantId, -1)} className="flex h-6 w-6 items-center justify-center rounded bg-[#f4f6f0] hover:bg-[#e8f0ea] disabled:opacity-40 dark:bg-muted dark:hover:bg-primary/20">
                            <Minus size={12} />
                          </button>
                          <strong className={cn("w-7 text-center", line.adjustable && line.stock <= minStock && "text-red-600")}>{line.stock}</strong>
                          <button type="button" aria-label={`Aumentar stock de ${label}`} disabled={!line.adjustable || loading || saving} onClick={() => quickAdjust(line.productId, line.variantId, 1)} className="flex h-6 w-6 items-center justify-center rounded bg-[#f4f6f0] hover:bg-[#e8f0ea] disabled:opacity-40 dark:bg-muted dark:hover:bg-primary/20">
                            <Plus size={12} />
                          </button>
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", state === "OK" && "bg-[#1a7f4b]/10 text-[#1a7f4b] dark:bg-green-500/20 dark:text-green-400", state === "Bajo" && "bg-accent/15 text-[#8a5f06] dark:bg-amber-500/20 dark:text-amber-400", state === "Agotado" && "bg-red-50 text-red-600 dark:bg-red-950/20 dark:text-red-400", state === "Inactiva" && "bg-[#f3f1e8] text-[#66736a] dark:bg-muted dark:text-muted-foreground")}>
                          {state}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {loading ? <tr><td colSpan={5} className="px-3 py-6 text-center text-[#66736a]">Cargando existencias…</td></tr> : null}
                {!loading && rows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-[#66736a]">
                      {lines.length === 0
                        ? "Ningún artículo lleva stock todavía. Para controlar uno aquí, edítalo en Catálogo y cambia su disponibilidad a «Disponible»."
                        : "No hay artículos que coincidan con la búsqueda o el filtro."}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </AdminCard>

        <AdminCard title="Historial de movimientos">
          <ul className="max-h-[420px] space-y-3 overflow-y-auto thin-scroll">
            {movements.map((m) => (
              <li key={m.id} className="text-[12px]">
                <p className="flex items-center justify-between gap-2">
                  <strong className="truncate">{m.productName}</strong>
                  <span className={cn("font-bold whitespace-nowrap", m.qty >= 0 ? "text-[#1a7f4b] dark:text-green-400" : "text-red-600 dark:text-red-400")}>
                    {m.qty >= 0 ? `+${m.qty}` : m.qty}
                  </span>
                </p>
                <p className="text-[#66736a] dark:text-gray-300">
                  {m.type === "entrada" ? "Entrada" : m.type === "salida" ? "Salida" : "Ajuste"} · {m.reason}
                </p>
                <p className="text-[11px] text-[#929b94] dark:text-gray-300">{m.date} · {m.user}</p>
              </li>
            ))}
            {!loading && movements.length === 0 ? <li className="text-[12px] text-[#66736a]">Aún no hay movimientos registrados.</li> : null}
          </ul>
        </AdminCard>
      </div>

      {modal ? (
        <AdminModal title="Registrar movimiento" onClose={() => setModal(false)}>
          <form onSubmit={submitMove} className="space-y-3">
            <label className="block text-[12.5px] font-bold">
              Artículo
              <select value={form.targetKey} onChange={(e) => setForm({ ...form, targetKey: e.target.value })} required className={`${adminInput} mt-1.5`}>
                {targets.map((line) => (
                  <option key={line.key} value={line.key}>{line.detail ? `${line.name} · ${line.detail}` : line.name}</option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tipo de movimiento">
              {(["entrada", "salida", "ajuste"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={form.type === t}
                  onClick={() => setForm({ ...form, type: t })}
                  className={cn("rounded-lg border px-3 py-2 text-[12.5px] font-bold capitalize", form.type === t ? "border-primary bg-primary/5 text-primary dark:border-[#78c895] dark:bg-[#78c895]/10 dark:text-[#78c895]" : "border-[#e5e8e3] dark:border-[#304036] dark:bg-[#17211a] dark:text-[#e8efe9]")}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-[12.5px] font-bold">
                Cantidad
                <input type="number" min={form.type === "ajuste" ? -100_000 : 1} max={100_000} step={1} value={form.qty} onChange={(e) => setForm({ ...form, qty: Number(e.target.value) })} className={`${adminInput} mt-1.5`} />
              </label>
              <label className="block text-[12.5px] font-bold">
                Motivo *
                <input required value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Ej. Ingreso de lote" className={`${adminInput} mt-1.5`} />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <GhostButton onClick={() => setModal(false)}>Cancelar</GhostButton>
              <PrimaryButton type="submit" disabled={!targets.length || saving}>Registrar</PrimaryButton>
            </div>
          </form>
        </AdminModal>
      ) : null}
    </div>
  );
}
