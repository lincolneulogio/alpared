"use client";

import { ChevronDown, Download, Plus, Save } from "lucide-react";
import { AdminSearch, GhostButton, PrimaryButton } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

interface InventoryToolbarProps {
  query: string;
  onQueryChange: (value: string) => void;
  cat: string;
  onCatChange: (value: string) => void;
  categories: [string, string][];
  minStockDraft: string;
  onMinStockDraftChange: (value: string) => void;
  minStockChanged: boolean;
  onSaveMinStock: () => void;
  loading: boolean;
  savingThreshold: boolean;
  onExport: () => void;
  onNewMovement: () => void;
}

export function InventoryToolbar(props: InventoryToolbarProps) {
  const { minStockChanged, loading, savingThreshold } = props;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl bg-white p-4 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]">
      <div className="w-full sm:w-auto sm:min-w-[220px] sm:max-w-sm sm:flex-1">
        <AdminSearch value={props.query} onChange={props.onQueryChange} placeholder="Buscar artículo..." />
      </div>
      <span className="relative w-full sm:w-52">
        <select
          value={props.cat}
          onChange={(e) => props.onCatChange(e.target.value)}
          aria-label="Filtrar inventario"
          className="w-full appearance-none rounded-lg border border-[#e5e8e3] bg-[#fafafa] px-3 py-2.5 pr-9 text-[12.5px] font-semibold focus:border-primary focus:outline-none dark:border-border dark:bg-input dark:text-foreground dark:[color-scheme:dark]"
        >
          <option value="todas">Todas las categorías</option>
          {props.categories.map(([slug, label]) => <option key={slug} value={slug}>{label}</option>)}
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
            value={props.minStockDraft}
            disabled={loading || savingThreshold}
            onChange={(e) => props.onMinStockDraftChange(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && minStockChanged) props.onSaveMinStock(); }}
            className="w-16 bg-transparent px-3 text-[13px] focus:outline-none disabled:opacity-60 dark:text-foreground dark:[color-scheme:dark]"
          />
          <button
            type="button"
            onClick={props.onSaveMinStock}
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
        <GhostButton className="h-10 px-3 py-0 text-[12px]" onClick={props.onExport}>
          <Download size={13} /> Excel
        </GhostButton>
        <PrimaryButton className="h-10 px-3 py-0 text-[12px]" onClick={props.onNewMovement}>
          <Plus size={14} /> Movimiento
        </PrimaryButton>
      </div>
    </div>
  );
}
