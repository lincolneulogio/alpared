"use client";

import { useState } from "react";
import { ChevronDown, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { formatPEN } from "@/lib/currency";
import { PRICE_LIMITS, type Availability, type CatalogCategory, type FacetOption, type ProductType } from "./data";
import { activeFilterCount, PRICE_STEP, type CatalogFilters } from "./filters";

export { createEmptyFilters, EMPTY_FILTERS, type CatalogFilters } from "./filters";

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

function FilterSection({ children }: { children: React.ReactNode }) {
  return <div className="mt-5 border-t border-[#eef0ec] pt-4 dark:border-[#304036]">{children}</div>;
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
  count: number;
  checked: boolean;
  onCheckedChange: () => void;
}) {
  // Una opción sin resultados no lleva a ningún sitio: se muestra atenuada.
  const disabled = count === 0 && !checked;
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex min-h-[36px] items-center gap-2.5 py-1.5 text-[13px] text-[#344054] sm:min-h-0 sm:py-1 dark:text-[#e8efe9]",
        disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
      )}
    >
      <Checkbox id={id} checked={checked} disabled={disabled} onCheckedChange={onCheckedChange} />
      <span className="min-w-0 flex-1 break-words">{label}</span>
      <span className="text-[12px] text-[#929b94] dark:text-[#a4b0a7]">({count})</span>
    </label>
  );
}

/** Campo de precio que se aplica al salir del campo o con Enter. */
function PriceInput({
  label,
  value,
  onCommit,
}: {
  label: string;
  value: number;
  onCommit: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const parsed = Number(draft);
    setDraft(null);
    if (draft.trim() !== "" && Number.isFinite(parsed)) onCommit(Math.round(parsed));
  };
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1 text-[11.5px] font-medium text-[#66736a] dark:text-[#a4b0a7]">
      {label}
      <input
        type="number"
        inputMode="numeric"
        min={PRICE_LIMITS.min}
        step={PRICE_STEP}
        value={draft ?? String(value)}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
        }}
        className="w-full rounded-lg border border-[#e5e8e3] bg-[#fafafa] px-2 py-1.5 text-[13px] text-[#17251c] focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none dark:border-[#304036] dark:bg-input dark:text-[#e8efe9]"
      />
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
  const [mobileOpen, setMobileOpen] = useState(false);
  const activeCount = activeFilterCount(filters, priceCeiling);
  const clampPrice = (value: number) => Math.min(priceCeiling, Math.max(PRICE_LIMITS.min, value));
  const setMinPrice = (value: number) => {
    const minPrice = clampPrice(value);
    onChange({ ...filters, minPrice, maxPrice: Math.max(minPrice, filters.maxPrice) });
  };
  const setMaxPrice = (value: number) => {
    const maxPrice = clampPrice(value);
    onChange({ ...filters, maxPrice, minPrice: Math.min(maxPrice, filters.minPrice) });
  };

  return (
    <>
      {/* Toggle solo mobile/tablet: evita 600-800px de filtros apilados antes de ver el catálogo */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          aria-controls="catalog-filters"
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
      <aside
        id="catalog-filters"
        className={cn(
          "rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]",
          mobileOpen ? "block" : "hidden",
          "lg:block",
          className,
        )}
        aria-label="Filtros del catálogo"
      >
        <h2 className="hidden items-center gap-2 text-[15px] font-bold text-[#17251c] lg:flex dark:text-[#e8efe9]">
          <SlidersHorizontal size={16} />
          Filtros
        </h2>

        {/* Buscar */}
        <div className="mt-5 lg:mt-5">
          <FilterTitle>Buscar en el catálogo</FilterTitle>
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#929b94] dark:text-[#a4b0a7]" />
            <input
              type="search"
              value={filters.query}
              onChange={(e) => onChange({ ...filters, query: e.target.value })}
              placeholder="Nombre o raza..."
              aria-label="Buscar en el catálogo"
              className="w-full rounded-lg border border-[#e5e8e3] bg-[#fafafa] py-2 pr-3 pl-9 text-[13px] text-[#17251c] placeholder:text-[#929b94] focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none dark:border-[#304036] dark:bg-input dark:text-[#e8efe9] dark:placeholder:text-[#a4b0a7]"
            />
          </div>
        </div>

        {/* Categoría */}
        <FilterSection>
          <FilterTitle>Categoría</FilterTitle>
          {categoryFacets.length === 0 ? (
            <p className="text-[12.5px] text-[#66736a] dark:text-[#a4b0a7]">Aún no hay categorías publicadas.</p>
          ) : (
            categoryFacets.map((facet) => (
              <FilterRow
                key={facet.value}
                id={`cat-${facet.value}`}
                label={facet.label}
                count={facet.count}
                checked={filters.categories.includes(facet.value)}
                onCheckedChange={() => onChange({ ...filters, categories: toggle(filters.categories, facet.value) })}
              />
            ))
          )}
        </FilterSection>

        {/* Precio */}
        <FilterSection>
          <FilterTitle>Precio (S/)</FilterTitle>
          <div className="flex items-end gap-2">
            <PriceInput label="Desde" value={filters.minPrice} onCommit={setMinPrice} />
            <span className="pb-2 text-[#929b94]">–</span>
            <PriceInput label="Hasta" value={filters.maxPrice} onCommit={setMaxPrice} />
          </div>
          <input
            type="range"
            min={PRICE_LIMITS.min}
            max={priceCeiling}
            step={PRICE_STEP}
            value={filters.maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            aria-label="Precio máximo"
            aria-valuetext={formatPEN(filters.maxPrice)}
            className="mt-3 w-full accent-[#164b2d] dark:accent-[#78c895]"
          />
          <p className="mt-1 text-[11.5px] text-[#66736a] dark:text-[#a4b0a7]">
            {formatPEN(filters.minPrice)} – {formatPEN(filters.maxPrice)}
          </p>
        </FilterSection>

        {/* Disponibilidad */}
        <FilterSection>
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
        </FilterSection>

        {/* Tipo */}
        {typeFacets.length > 0 ? (
          <FilterSection>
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
          </FilterSection>
        ) : null}

        <button
          type="button"
          onClick={onClear}
          disabled={activeCount === 0}
          className="mt-5 flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg py-2 text-[12.5px] font-semibold text-[#66736a] transition-colors hover:bg-[#f4f6f0] hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#a4b0a7] dark:hover:bg-[#243229] dark:hover:text-[#78c895]"
        >
          <RotateCcw size={13} />
          Limpiar filtros
        </button>
      </aside>
    </>
  );
}
