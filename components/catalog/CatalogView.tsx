"use client";

import { useEffect, useMemo, useState } from "react";
import { SearchX, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { formatPEN } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { AVAILABILITY_FACETS, PAGE_SIZE, PRICE_LIMITS, TYPE_FACETS, type CatalogProduct, type ViewMode } from "./data";
import { CatalogCard } from "./CatalogCard";
import { CatalogToolbar } from "./CatalogToolbar";
import { FilterSidebar } from "./FilterSidebar";
import { applyFilters, applySort, buildFacets, priceCeilingOf, type CatalogFilters, type CategoryOption } from "./filters";
import { Pagination } from "./Pagination";
import { useCatalogFilters } from "./useCatalogFilters";

interface ActiveChip {
  key: string;
  label: string;
  remove: (filters: CatalogFilters) => CatalogFilters;
}

function activeChips(filters: CatalogFilters, categoryLabels: Map<string, string>, priceCeiling: number): ActiveChip[] {
  const chips: ActiveChip[] = [];
  const query = filters.query.trim();
  if (query) chips.push({ key: "q", label: `“${query}”`, remove: (f) => ({ ...f, query: "" }) });
  for (const category of filters.categories) {
    chips.push({
      key: `cat-${category}`,
      label: categoryLabels.get(category) ?? category,
      remove: (f) => ({ ...f, categories: f.categories.filter((value) => value !== category) }),
    });
  }
  for (const availability of filters.availabilities) {
    chips.push({
      key: `av-${availability}`,
      label: AVAILABILITY_FACETS.find((facet) => facet.value === availability)?.label ?? availability,
      remove: (f) => ({ ...f, availabilities: f.availabilities.filter((value) => value !== availability) }),
    });
  }
  for (const type of filters.types) {
    chips.push({
      key: `type-${type}`,
      label: TYPE_FACETS.find((facet) => facet.value === type)?.label ?? type,
      remove: (f) => ({ ...f, types: f.types.filter((value) => value !== type) }),
    });
  }
  if (filters.minPrice !== PRICE_LIMITS.min || filters.maxPrice !== priceCeiling) {
    chips.push({
      key: "price",
      label: `${formatPEN(filters.minPrice)} – ${formatPEN(filters.maxPrice)}`,
      remove: (f) => ({ ...f, minPrice: PRICE_LIMITS.min, maxPrice: priceCeiling }),
    });
  }
  return chips;
}

/** Vista del catálogo: filtros + grid + paginación. Los filtros viven en la URL. */
export function CatalogView({
  products,
  categories = [],
}: {
  products: CatalogProduct[];
  /** Categorías activas: aparecen en el filtro aunque aún no tengan artículos. */
  categories?: CategoryOption[];
}) {
  const priceCeiling = useMemo(() => priceCeilingOf(products), [products]);
  const { filters, setFilters, sort, setSort, clearFilters } = useCatalogFilters(priceCeiling);
  const [view, setView] = useState<ViewMode>("grid");
  const [page, setPage] = useState(1);

  const facets = useMemo(() => buildFacets(filters, products, categories), [filters, products, categories]);
  const categoryLabels = useMemo(
    () => new Map(facets.categories.map((facet) => [facet.value, facet.label])),
    [facets.categories],
  );
  const chips = activeChips(filters, categoryLabels, priceCeiling);
  const filtered = useMemo(() => applySort(applyFilters(filters, products), sort), [filters, products, sort]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const title =
    filters.categories.length === 1 ? (categoryLabels.get(filters.categories[0]) ?? "Todo el catálogo") : "Todo el catálogo";

  // Volver a la primera página cuando cambian los filtros o el orden
  useEffect(() => {
    setPage(1);
  }, [filters, sort]);

  return (
    <div className="mx-auto grid w-full max-w-7xl min-w-0 gap-4 px-4 py-6 sm:gap-6 sm:px-6 sm:py-8 lg:grid-cols-[250px_minmax(0,1fr)]">
      <FilterSidebar
        filters={filters}
        onChange={setFilters}
        onClear={clearFilters}
        categoryFacets={facets.categories}
        availabilityFacets={facets.availabilities}
        typeFacets={facets.types}
        priceCeiling={priceCeiling}
        className="h-fit lg:sticky lg:top-24"
      />

      <div className="min-w-0">
        <CatalogToolbar title={title} total={filtered.length} sort={sort} onSortChange={setSort} view={view} onViewChange={setView} />

        {chips.length > 0 ? (
          <ul className="mt-4 flex flex-wrap items-center gap-2" aria-label="Filtros activos">
            {chips.map((chip) => (
              <li key={chip.key}>
                <button
                  type="button"
                  onClick={() => setFilters(chip.remove(filters))}
                  aria-label={`Quitar filtro ${chip.label}`}
                  className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-[#d9e3d6] bg-white px-3 py-1 text-[12px] font-semibold text-primary transition-colors hover:border-primary hover:bg-[#eef3ec] dark:border-[#304036] dark:bg-card dark:text-[#78c895] dark:hover:bg-[#1b3427]"
                >
                  {chip.label}
                  <X size={13} aria-hidden />
                </button>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-[32px] px-2 text-[12px] font-semibold text-[#66736a] underline-offset-2 hover:text-primary hover:underline dark:text-[#a4b0a7] dark:hover:text-[#78c895]"
              >
                Limpiar todo
              </button>
            </li>
          </ul>
        ) : null}

        {visible.length === 0 ? (
          <div className="mt-6 flex flex-col items-center gap-3 rounded-xl bg-white px-6 py-16 text-center shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#eef3ec] dark:bg-[#1b3427]">
              <SearchX size={22} className="text-primary dark:text-[#78c895]" />
            </span>
            {products.length === 0 ? (
              <>
                <p className="text-[15px] font-bold text-[#17251c] dark:text-[#e8efe9]">Aún no hay artículos publicados</p>
                <p className="max-w-[320px] text-[13px] text-[#66736a] dark:text-[#a4b0a7]">
                  Estamos preparando el catálogo. Vuelve pronto o escríbenos para cotizar.
                </p>
              </>
            ) : (
              <>
                <p className="text-[15px] font-bold text-[#17251c] dark:text-[#e8efe9]">Sin resultados</p>
                <p className="max-w-[320px] text-[13px] text-[#66736a] dark:text-[#a4b0a7]">
                  No encontramos artículos con esos filtros. Prueba con otra búsqueda o limpia los filtros.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-1 rounded-lg bg-primary px-5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-primary-hover"
                >
                  Limpiar filtros
                </button>
              </>
            )}
          </div>
        ) : (
          <motion.div
            layout
            className={cn(
              "mt-5 grid gap-3 sm:gap-4",
              view === "grid" ? "grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3" : "grid-cols-1",
            )}
          >
            <AnimatePresence mode="popLayout">
              {visible.map((product) => (
                <motion.div
                  key={product.id}
                  layout
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.2 }}
                >
                  <CatalogCard product={product} layout={view} />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        <Pagination page={safePage} totalPages={totalPages} onChange={setPage} />
      </div>
    </div>
  );
}
