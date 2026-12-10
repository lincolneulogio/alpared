"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import type { SortKey } from "./data";
import { createEmptyFilters, filtersFromParams, filtersToParams, type CatalogFilters } from "./filters";

/**
 * Estado de filtros y orden del catálogo, sincronizado con la URL
 * (?q=&categoria=&especie=&raza=&procedencia=&precio_min=&precio_max=&orden=).
 * La URL se actualiza con history.replaceState: no recarga datos del servidor.
 */
export function useCatalogFilters(priceCeiling: number): {
  filters: CatalogFilters;
  setFilters: (next: CatalogFilters) => void;
  sort: SortKey;
  setSort: (next: SortKey) => void;
  clearFilters: () => void;
} {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const paramsString = searchParams.toString();

  const [state, setState] = useState(() => filtersFromParams(new URLSearchParams(paramsString), priceCeiling));
  const ownParams = filtersToParams(state.filters, state.sort, priceCeiling).toString();
  // Queries escritas por este hook cuyo eco en useSearchParams aún puede llegar.
  // No se adoptan: así teclear rápido en la búsqueda no se pisa con un valor viejo.
  const pendingWrites = useRef<string[]>([]);

  // La URL cambió desde fuera (enlace de categoría, atrás/adelante): se adopta.
  useEffect(() => {
    const pending = pendingWrites.current;
    const echoIndex = pending.indexOf(paramsString);
    if (echoIndex !== -1) {
      pendingWrites.current = pending.slice(echoIndex + 1);
      return;
    }
    pendingWrites.current = [];
    const next = filtersFromParams(new URLSearchParams(paramsString), priceCeiling);
    const nextParams = filtersToParams(next.filters, next.sort, priceCeiling).toString();
    setState((current) =>
      filtersToParams(current.filters, current.sort, priceCeiling).toString() === nextParams ? current : next,
    );
  }, [paramsString, priceCeiling]);

  // El estado cambió desde los filtros: se refleja en la URL.
  useEffect(() => {
    if (ownParams === window.location.search.replace(/^\?/, "")) return;
    pendingWrites.current = [...pendingWrites.current, ownParams];
    const url = `${pathname}${ownParams ? `?${ownParams}` : ""}${window.location.hash}`;
    window.history.replaceState(window.history.state, "", url);
  }, [ownParams, pathname]);

  const setFilters = useCallback((filters: CatalogFilters) => setState((current) => ({ ...current, filters })), []);
  const setSort = useCallback((sort: SortKey) => setState((current) => ({ ...current, sort })), []);
  const clearFilters = useCallback(
    () => setState((current) => ({ ...current, filters: createEmptyFilters(priceCeiling) })),
    [priceCeiling],
  );

  return { filters: state.filters, setFilters, sort: state.sort, setSort, clearFilters };
}
