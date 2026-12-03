"use client";

import { useState } from "react";
import { ChevronDown, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import {
  PRICE_LIMITS,
  type Availability,
  type CatalogCategory,
  type FacetOption,
  type ProductType,
} from "./data";

export interface CatalogFilters {
  query: string;
  categories: CatalogCategory[];
  availabilities: Availability[];
  types: ProductType[];
  minPrice: number;
  maxPrice: number;
}

export const EMPTY_FILTERS: CatalogFilters = {
  query: "",
  categories: [],
  availabilities: [],
  types: [],
  minPrice: PRICE_LIMITS.min,
  maxPrice: PRICE_LIMITS.max,
};

export function createEmptyFilters(priceCeiling: number = PRICE_LIMITS.max): CatalogFilters {
  return { ...EMPTY_FILTERS, maxPrice: priceCeiling };
}

interface FilterSidebarProps {
  filters: CatalogFilters;
  onChange: (next: CatalogFilters) => void;
  onClear: () => void;
  categoryFacets: FacetOption<CatalogCategory>[];
  availabilityFacets: FacetOption<Availability>[];
  typeFacets: FacetOption<ProductType>[];
  priceCeiling: number;
  className?: string;
}

function toggle<T extends string>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

function FilterTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="mb-2.5 text-[12.5px] font-bold text-[#17251c] dark:text-[#e8efe9]">{children}</h3>;
}

function FilterRow({
  id,
  label,
  count,
  checked,
  onCheckedChange,
}: {
  id: string;
  label: string;
  count?: number;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <label htmlFor={id} className="flex min-h-[36px] cursor-pointer items-center gap-2.5 py-1.5 text-[13px] text-[#344054] sm:min-h-0 sm:py-1 dark:text-[#e8efe9]">
      <Checkbox id={id} checked={checked} onCheckedChange={(v) => onCheckedChange(v === true)} />
      <span className="min-w-0 flex-1 break-words">{label}</span>
      {typeof count === "number" ? <span className="text-[12px] text-[#929b94] dark:text-[#a4b0a7]">({count})</span> : null}
    </label>
  );
}

/** Panel lateral de filtros reutilizable. */
export function FilterSidebar({
  filters,
  onChange,
  onClear,
  categoryFacets,
  availabilityFacets,
  typeFacets,
  priceCeiling,
  className,
}: FilterSidebarProps) {
  const minPriceOptions = [0, 50, 100, 500, 1000, 2000, priceCeiling]
    .filter((value, index, values) => value <= priceCeiling && values.indexOf(value) === index)
    .sort((a, b) => a - b);
  const maxPriceOptions = [500, 1000, 1500, 2000, 3000, 5000, priceCeiling]
    .filter((value, index, values) => value <= priceCeiling && values.indexOf(value) === index)
    .sort((a, b) => a - b);
  const [mobileOpen, setMobileOpen] = useState(false);
  const hasActive =
    filters.query !== "" ||
    filters.categories.length > 0 ||
    filters.availabilities.length > 0 ||
    filters.types.length > 0 ||
    filters.minPrice !== PRICE_LIMITS.min ||
    filters.maxPrice !== priceCeiling;

  const activeCount =
    (filters.query !== "" ? 1 : 0) +
    filters.categories.length +
    filters.availabilities.length +
    filters.types.length +
    (filters.minPrice !== PRICE_LIMITS.min || filters.maxPrice !== priceCeiling ? 1 : 0);

  return (
    <>
      {/* Toggle solo mobile/tablet: evita 600-800px de filtros apilados antes de ver el catálogo */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          className="flex w-full items-center justify-between rounded-xl bg-white px-4 py-3 text-[14px] font-bold text-[#17251c] shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:text-[#e8efe9] dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal size={16} />
            Filtros
            {activeCount > 0 ? (
              <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-white">{activeCount}</span>
            ) : null}
          </span>
          <ChevronDown size={16} className={cn("transition-transform", mobileOpen && "rotate-180")} />
        </button>
      </div>
    <aside className={cn("rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]", mobileOpen ? "block" : "hidden", "lg:block", className)} aria-label="Filtros del catálogo">
      <h2 className="hidden items-center gap-2 text-[15px] font-bold text-[#17251c] lg:flex dark:text-[#e8efe9]">
        <SlidersHorizontal size={16} />
        Filtros
      </h2>

      {/* Buscar */}
      <div className="mt-5">
        <FilterTitle>Buscar en el catálogo</FilterTitle>
        <div className="relative">
          <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#929b94] dark:text-[#a4b0a7]" />
          <input
            type="search"
            value={filters.query}
            onChange={(e) => onChange({ ...filters, query: e.target.value })}
            placeholder="Buscar por nombre..."
            aria-label="Buscar en el catálogo por nombre"
            className="w-full rounded-lg border border-[#e5e8e3] bg-[#fafafa] py-2 pr-3 pl-9 text-[13px] text-[#17251c] placeholder:text-[#929b94] focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none dark:bg-input dark:text-[#e8efe9] dark:border-[#304036] dark:placeholder:text-[#a4b0a7]"
          />
        </div>
      </div>

      {/* Categoría */}
      <div className="mt-5 border-t border-[#eef0ec] pt-4 dark:border-[#304036]">
        <FilterTitle>Categoría</FilterTitle>
        {categoryFacets.map((facet) => (
          <FilterRow
            key={facet.value}
            id={`cat-${facet.value}`}
            label={facet.label}
            count={facet.count}
            checked={filters.categories.includes(facet.value)}
            onCheckedChange={() => onChange({ ...filters, categories: toggle(filters.categories, facet.value) })}
          />
        ))}
      </div>

      {/* Precio */}
      <div className="mt-5 border-t border-[#eef0ec] pt-4">
        <FilterTitle>Precio (S/)</FilterTitle>
        <input
          type="range"
          min={PRICE_LIMITS.min}
          max={priceCeiling}
          step={50}
          value={filters.maxPrice}
          onChange={(e) => onChange({ ...filters, maxPrice: Number(e.target.value) })}
          aria-label="Precio máximo"
          className="w-full accent-[#164b2d]"
        />
        <div className="mt-2 flex items-center gap-2">
          <select
            value={filters.minPrice}
            onChange={(e) => onChange({ ...filters, minPrice: Math.min(Number(e.target.value), filters.maxPrice) })}
            aria-label="Precio mínimo"
            className="w-full rounded-lg border border-[#e5e8e3] bg-[#fafafa] px-2 py-1.5 text-[13px] focus:border-primary focus:outline-none"
          >
            {minPriceOptions.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
          <span className="text-[#929b94]">–</span>
          <select
            value={filters.maxPrice}
            onChange={(e) => onChange({ ...filters, maxPrice: Math.max(filters.minPrice, Number(e.target.value)) })}
            aria-label="Precio máximo"
            className="w-full rounded-lg border border-[#e5e8e3] bg-[#fafafa] px-2 py-1.5 text-[13px] focus:border-primary focus:outline-none"
          >
            {maxPriceOptions.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Disponibilidad */}
      <div className="mt-5 border-t border-[#eef0ec] pt-4">
        <FilterTitle>Disponibilidad</FilterTitle>
        {availabilityFacets.map((facet) => (
          <FilterRow
            key={facet.value}
            id={`av-${facet.value}`}
            label={facet.label}
            count={facet.count}
            checked={filters.availabilities.includes(facet.value)}
            onCheckedChange={() => onChange({ ...filters, availabilities: toggle(filters.availabilities, facet.value) })}
          />
        ))}
      </div>

      {/* Tipo */}
      <div className="mt-5 border-t border-[#eef0ec] pt-4">
        <FilterTitle>Tipo</FilterTitle>
        {typeFacets.map((facet) => (
          <FilterRow
            key={facet.value}
            id={`type-${facet.value}`}
            label={facet.label}
            count={facet.count}
            checked={filters.types.includes(facet.value)}
            onCheckedChange={() => onChange({ ...filters, types: toggle(filters.types, facet.value) })}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={onClear}
        disabled={!hasActive}
        className="mt-5 flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg py-2 text-[12.5px] font-semibold text-[#66736a] transition-colors hover:bg-[#f4f6f0] hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#a4b0a7] dark:hover:bg-[#243229] dark:hover:text-[#78c895]"
      >
        <RotateCcw size={13} />
        Limpiar filtros
      </button>
    </aside>
    </>
  );
}
