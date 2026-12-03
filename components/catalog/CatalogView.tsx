"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SearchX } from "lucide-react";
import {
  AVAILABILITY_FACETS,
  PAGE_SIZE,
  TYPE_FACETS,
  type Availability,
  type CatalogCategory,
  type CatalogProduct,
  type FacetOption,
  type SortKey,
  type ViewMode,
} from "./data";
import { CatalogCard } from "./CatalogCard";
import { CatalogToolbar } from "./CatalogToolbar";
import { createEmptyFilters, FilterSidebar, type CatalogFilters } from "./FilterSidebar";
import { Pagination } from "./Pagination";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "motion/react";

function applyFilters(filters: CatalogFilters, products: CatalogProduct[]) {
  const query = filters.query.trim().toLowerCase();
  return products.filter((p) => {
    if (query && !`${p.name} ${p.description} ${p.categoryLabel}`.toLowerCase().includes(query)) return false;
    if (filters.categories.length > 0 && !filters.categories.includes(p.category)) return false;
    if (filters.availabilities.length > 0 && !filters.availabilities.includes(p.availability)) return false;
    if (filters.types.length > 0 && !filters.types.includes(p.type)) return false;
    if (p.priceValue < filters.minPrice || p.priceValue > filters.maxPrice) return false;
    return true;
  });
}

function applySort(products: ReturnType<typeof applyFilters>, sort: SortKey) {
  const list = [...products];
  switch (sort) {
    case "precio-menor":
      return list.sort((a, b) => a.priceValue - b.priceValue);
    case "precio-mayor":
      return list.sort((a, b) => b.priceValue - a.priceValue);
    case "nombre-az":
      return list.sort((a, b) => a.name.localeCompare(b.name, "es"));
    default:
      return list;
  }
}

/** Vista del catálogo: filtros + grid + paginación (estado cliente). */
export function CatalogView({ products }: { products: CatalogProduct[] }) {
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get("categoria");
  const priceCeiling = useMemo(() => {
    const maxPrice = products.reduce((maximum, product) => Math.max(maximum, product.priceValue), 0);
    return Math.max(500, Math.ceil(maxPrice / 500) * 500);
  }, [products]);
  const [filters, setFilters] = useState<CatalogFilters>(() => createEmptyFilters(priceCeiling));

  useEffect(() => {
    const categories = categoryParam ? [categoryParam] : [];
    setFilters((current) => current.categories.length === categories.length && current.categories[0] === categories[0]
      ? current
      : { ...current, categories });
  }, [categoryParam]);
  const [sort, setSort] = useState<SortKey>("relevantes");
  const [view, setView] = useState<ViewMode>("grid");
  const [page, setPage] = useState(1);

  const categoryFacets = useMemo<FacetOption<CatalogCategory>[]>(() => {
    const counts = new Map<string, { label: string; count: number }>();
    for (const product of products) {
      const current = counts.get(product.category);
      counts.set(product.category, {
        label: product.categoryLabel,
        count: (current?.count ?? 0) + 1,
      });
    }
    return [...counts.entries()].map(([value, { label, count }]) => ({ value, label, count }));
  }, [products]);
  const availabilityFacets = useMemo<FacetOption<Availability>[]>(
    () => AVAILABILITY_FACETS.map((facet) => ({
      ...facet,
      count: products.filter((product) => product.availability === facet.value).length,
    })),
    [products],
  );
  const typeFacets = useMemo(
    () => TYPE_FACETS.map((facet) => ({
      ...facet,
      count: products.filter((product) => product.type === facet.value).length,
    })),
    [products],
  );
  const filtered = useMemo(() => applySort(applyFilters(filters, products), sort), [filters, products, sort]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // Volver a la primera página cuando cambian los filtros o el orden
  useEffect(() => {
    setPage(1);
  }, [filters, sort]);

  return (
    <div className="mx-auto grid w-full max-w-7xl min-w-0 gap-4 px-4 py-6 sm:gap-6 sm:px-6 sm:py-8 lg:grid-cols-[250px_minmax(0,1fr)]">
      <FilterSidebar
        filters={filters}
        onChange={setFilters}
        onClear={() => setFilters(createEmptyFilters(priceCeiling))}
        categoryFacets={categoryFacets}
        availabilityFacets={availabilityFacets}
        typeFacets={typeFacets}
        priceCeiling={priceCeiling}
        className="h-fit lg:sticky lg:top-24"
      />

      <div className="min-w-0">
        <CatalogToolbar total={filtered.length} sort={sort} onSortChange={setSort} view={view} onViewChange={setView} />

        {visible.length === 0 ? (
          <div className="mt-6 flex flex-col items-center gap-3 rounded-xl bg-white px-6 py-16 text-center shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#eef3ec] dark:bg-[#1b3427]">
              <SearchX size={22} className="text-primary dark:text-[#78c895]" />
            </span>
            <p className="text-[15px] font-bold text-[#17251c] dark:text-[#e8efe9]">Sin resultados</p>
            <p className="max-w-[320px] text-[13px] text-[#66736a] dark:text-[#a4b0a7]">
              No encontramos artículos con esos filtros. Prueba con otra búsqueda o limpia los filtros.
            </p>
            <button
              type="button"
              onClick={() => setFilters(createEmptyFilters(priceCeiling))}
              className="mt-1 rounded-lg bg-primary px-5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-primary-hover"
            >
              Limpiar filtros
            </button>
          </div>
        ) : (
          <motion.div
            layout
            className={cn(
              "mt-5 grid gap-3 sm:gap-4",
              view === "grid" ? "grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3" : "grid-cols-1"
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
