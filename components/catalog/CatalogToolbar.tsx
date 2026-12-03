"use client";

import { ChevronDown, LayoutGrid, List } from "lucide-react";
import { cn } from "@/lib/utils";
import { countItems } from "@/lib/catalog/terminology";
import { SORT_OPTIONS, type SortKey, type ViewMode } from "./data";

interface CatalogToolbarProps {
  title?: string;
  total: number;
  sort: SortKey;
  onSortChange: (sort: SortKey) => void;
  view: ViewMode;
  onViewChange: (view: ViewMode) => void;
}

/** Barra superior del grid: título + orden + conteo + vista. */
export function CatalogToolbar({ title = "Todo el catálogo", total, sort, onSortChange, view, onViewChange }: CatalogToolbarProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="font-heading text-[22px] font-bold text-[#17251c] dark:text-[#e8efe9]">{title}</h2>
        <p className="mt-0.5 max-w-[420px] text-[12.5px] text-balance text-[#66736a] dark:text-[#a4b0a7]">
          Explora nuestra selección de ovinos y camélidos de los Andes.
        </p>
      </div>
      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-3">
        <label className="flex min-w-0 items-center gap-2 text-[12.5px] text-[#66736a] dark:text-[#a4b0a7]">
          Ordenar por
          <span className="relative min-w-0">
            <select
              value={sort}
              onChange={(e) => onSortChange(e.target.value as SortKey)}
              aria-label="Ordenar catálogo"
              className="max-w-full appearance-none rounded-lg border border-[#e5e8e3] bg-white py-2 pr-8 pl-3 text-[12.5px] font-medium text-[#17251c] focus:border-primary focus:outline-none dark:bg-card dark:text-[#e8efe9] dark:border-[#304036]"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[#66736a] dark:text-[#a4b0a7]" />
          </span>
        </label>
        <span className="text-[12.5px] text-[#66736a] dark:text-[#a4b0a7]" aria-live="polite">
          {countItems(total)}
        </span>
        <div className="flex items-center rounded-lg border border-[#e5e8e3] bg-white p-0.5 dark:bg-card dark:border-[#304036]" role="group" aria-label="Cambiar vista">
          <button
            type="button"
            onClick={() => onViewChange("grid")}
            aria-label="Vista en cuadrícula"
            aria-pressed={view === "grid"}
            className={cn("flex h-9 w-9 items-center justify-center rounded-md transition-colors sm:h-auto sm:w-auto sm:p-1.5", view === "grid" ? "bg-primary text-white" : "text-[#66736a] hover:text-primary dark:text-[#a4b0a7] dark:hover:text-[#78c895]")}
          >
            <LayoutGrid size={15} />
          </button>
          <button
            type="button"
            onClick={() => onViewChange("list")}
            aria-label="Vista en lista"
            aria-pressed={view === "list"}
            className={cn("flex h-9 w-9 items-center justify-center rounded-md transition-colors sm:h-auto sm:w-auto sm:p-1.5", view === "list" ? "bg-primary text-white" : "text-[#66736a] hover:text-primary dark:text-[#a4b0a7] dark:hover:text-[#78c895]")}
          >
            <List size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
