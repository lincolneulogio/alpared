"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useQueryState, parseAsString } from "nuqs";
import { downloadExcel } from "@/components/admin/excel";
import { InventoryTable } from "./inventory/InventoryTable";
import { InventoryToolbar } from "./inventory/InventoryToolbar";
import { MovementHistory } from "./inventory/MovementHistory";
import { MovementModal } from "./inventory/MovementModal";
import { filterLines, linesOf, type MovementForm } from "./inventory/inventory-model";
import { useInventoryData } from "./inventory/useInventoryData";
import { useQuickAdjust } from "./inventory/useQuickAdjust";

export function InventarioView() {
  const data = useInventoryData();
  const { log, products, minStock, minStockDraft, loading, saving, error, registerMovement } = data;
  const quickAdjust = useQuickAdjust({ products, setProducts: data.setProducts, registerMovement, savingRef: data.savingRef });
  /* ─── nuqs: filtros en URL (?q=&cat=) ──────────────────── */
  const [query, setQuery] = useQueryState("q", parseAsString.withDefault(""));
  const [cat, setCat] = useQueryState("cat", parseAsString.withDefault("todas"));
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState<MovementForm>({ targetKey: "", type: "entrada", qty: 1, reason: "" });

  const lines = useMemo(() => products.flatMap(linesOf), [products]);
  const categories = useMemo(() => {
    const labels = new Map<string, string>();
    for (const line of lines) labels.set(line.category, line.categoryLabel);
    return [...labels.entries()].sort((left, right) => left[1].localeCompare(right[1], "es"));
  }, [lines]);
  const targets = useMemo(() => lines.filter((line) => line.adjustable), [lines]);
  const rows = useMemo(() => filterLines(lines, query, cat, minStock), [lines, query, cat, minStock]);
  /* Por defecto, el primer artículo ajustable */
  const formView: MovementForm = { ...form, targetKey: form.targetKey || targets[0]?.key || "" };

  const exportCSV = () =>
    downloadExcel(
      "inventario",
      ["Artículo", "Variante", "Categoría", "Stock", "Estado"],
      rows.map((line) => [line.name, line.detail ?? "", line.categoryLabel, line.stock, line.stock === 0 ? "Agotado" : line.stock <= minStock ? "Bajo" : "OK"]),
    );

  const submitMove = async (e: FormEvent) => {
    e.preventDefault();
    const target = targets.find((line) => line.key === formView.targetKey) ?? lines.find((line) => line.key === formView.targetKey);
    if (!target) return;
    const reason = formView.reason.trim() || (formView.type === "entrada" ? "Entrada registrada" : formView.type === "salida" ? "Salida registrada" : "Ajuste");
    const saved = await registerMovement({
      productId: target.productId,
      ...(target.variantId ? { variantId: target.variantId } : {}),
      type: formView.type,
      quantity: formView.qty,
      reason,
    });
    if (!saved) return;
    const signed = formView.type === "salida" ? -formView.qty : formView.qty;
    log(`Registró ${formView.type} de stock (${signed}) en ${target.detail ? `${target.name} · ${target.detail}` : target.name}`, "Inventario");
    setModal(false);
  };

  return (
    <div className="space-y-4">
      {error ? <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-[12.5px] text-red-700">{error}</p> : null}
      <div className="rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-[12.5px] text-[#475467] dark:text-muted-foreground">
        <p>
          <strong className="text-[#17251c] dark:text-foreground">Aquí solo se controlan los artículos «Disponible»</strong>: los que ya compraste y tienes guardados. Su stock se descuenta solo al confirmar el pago de un pedido.
        </p>
        {!loading && data.onDemandCount > 0 ? (
          <p className="mt-1">
            {data.onDemandCount === 1 ? "1 artículo es" : `${data.onDemandCount} artículos son`} «Bajo pedido» y no {data.onDemandCount === 1 ? "aparece" : "aparecen"} aquí: se compran al proveedor cuando el cliente hace el pedido, así que no llevan stock.
          </p>
        ) : null}
      </div>
      <InventoryToolbar
        query={query}
        onQueryChange={setQuery}
        cat={cat}
        onCatChange={(value) => void setCat(value)}
        categories={categories}
        minStockDraft={minStockDraft}
        onMinStockDraftChange={data.setMinStockDraft}
        minStockChanged={minStockDraft.trim() !== "" && Number(minStockDraft) !== minStock}
        onSaveMinStock={() => void data.saveMinStock()}
        loading={loading}
        savingThreshold={data.savingThreshold}
        onExport={exportCSV}
        onNewMovement={() => setModal(true)}
      />

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_340px]">
        <InventoryTable rows={rows} totalLines={lines.length} minStock={minStock} loading={loading} saving={saving} onAdjust={quickAdjust} />
        <MovementHistory movements={data.movements} loading={loading} />
      </div>

      {modal ? (
        <MovementModal form={formView} onFormChange={setForm} targets={targets} saving={saving} onSubmit={submitMove} onClose={() => setModal(false)} />
      ) : null}
    </div>
  );
}
