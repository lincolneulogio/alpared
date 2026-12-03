import type { SortingState } from "@tanstack/react-table";

const EMPTY_SORTING: SortingState = [];

/*
 * Parser definido fuera del componente: nuqs compara el `defaultValue` por
 * identidad; si se creara un `[]` nuevo en cada render, `sorting` y `setSorting`
 * cambiarían en cada render y forzarían recomputar la tabla constantemente.
 */
export const SORTING_PARSER = {
  parse: (value: string): SortingState => {
    try {
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed) ? (parsed as SortingState) : EMPTY_SORTING;
    } catch {
      return EMPTY_SORTING;
    }
  },
  serialize: (value: SortingState) => JSON.stringify(value),
  eq: (a: SortingState, b: SortingState) => JSON.stringify(a) === JSON.stringify(b),
  defaultValue: EMPTY_SORTING,
};
