"use client";

import { Minus, Plus } from "lucide-react";
import { AdminCard } from "@/components/admin/ui";
import { cn } from "@/lib/utils";
import { stockState, type StockLine, type StockState } from "./inventory-model";

const HEAD = ["Artículo", "Variante", "Categoría", "Stock", "Estado"];
const STEP_BUTTON = "flex h-6 w-6 items-center justify-center rounded bg-[#f4f6f0] hover:bg-[#e8f0ea] disabled:opacity-40 dark:bg-muted dark:hover:bg-primary/20";
const MESSAGE_CELL = "px-3 py-6 text-center text-[#66736a]";

function StateBadge({ state }: { state: StockState }) {
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", state === "OK" && "bg-[#1a7f4b]/10 text-[#1a7f4b] dark:bg-green-500/20 dark:text-green-400", state === "Bajo" && "bg-accent/15 text-[#8a5f06] dark:bg-amber-500/20 dark:text-amber-400", state === "Agotado" && "bg-red-50 text-red-600 dark:bg-red-950/20 dark:text-red-400", state === "Inactiva" && "bg-[#f3f1e8] text-[#66736a] dark:bg-muted dark:text-muted-foreground")}>
      {state}
    </span>
  );
}

interface InventoryTableProps {
  rows: StockLine[];
  totalLines: number;
  minStock: number;
  loading: boolean;
  saving: boolean;
  onAdjust: (productId: string, variantId: string | null, direction: 1 | -1) => void;
}

export function InventoryTable({ rows, totalLines, minStock, loading, saving, onAdjust }: InventoryTableProps) {
  return (
    <AdminCard title={`Existencias (${rows.length})`}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-[12.5px]">
          <thead>
            <tr className="text-[#66736a] dark:text-gray-300">
              {HEAD.map((h, i) => (
                <th key={h} scope="col" className={cn("bg-[#faf8f1] px-3 py-2.5 font-semibold dark:bg-muted", i === 0 && "first:rounded-l-lg", i === 4 && "last:rounded-r-lg")}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eef0ec] dark:divide-border">
            {rows.map((line) => {
              const label = line.detail ? `${line.name}, ${line.detail}` : line.name;
              return (
                <tr key={line.key} className={line.adjustable ? "" : "opacity-60"}>
                  <td className="px-3 py-2.5 font-bold">{line.name}</td>
                  <td className="px-3 py-2.5 text-[#475467] dark:text-gray-300">{line.detail ?? "—"}</td>
                  <td className="px-3 py-2.5 text-[#475467] dark:text-gray-300">{line.categoryLabel}</td>
                  <td className="px-3 py-2.5">
                    <span className="inline-flex items-center gap-1">
                      <button type="button" aria-label={`Reducir stock de ${label}`} disabled={!line.adjustable || line.stock === 0 || loading || saving} onClick={() => onAdjust(line.productId, line.variantId, -1)} className={STEP_BUTTON}>
                        <Minus size={12} />
                      </button>
                      <strong className={cn("w-7 text-center", line.adjustable && line.stock <= minStock && "text-red-600")}>{line.stock}</strong>
                      <button type="button" aria-label={`Aumentar stock de ${label}`} disabled={!line.adjustable || loading || saving} onClick={() => onAdjust(line.productId, line.variantId, 1)} className={STEP_BUTTON}>
                        <Plus size={12} />
                      </button>
                    </span>
                  </td>
                  <td className="px-3 py-2.5"><StateBadge state={stockState(line, minStock)} /></td>
                </tr>
              );
            })}
            {loading ? <tr><td colSpan={5} className={MESSAGE_CELL}>Cargando existencias…</td></tr> : null}
            {!loading && rows.length === 0 ? (
              <tr>
                <td colSpan={5} className={MESSAGE_CELL}>
                  {totalLines === 0
                    ? "Ningún artículo lleva stock todavía. Para controlar uno aquí, edítalo en Catálogo y cambia su disponibilidad a «Disponible»."
                    : "No hay artículos que coincidan con la búsqueda o el filtro."}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </AdminCard>
  );
}
