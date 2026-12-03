import {
  AVAILABILITY_FACETS,
  PRICE_LIMITS,
  SORT_OPTIONS,
  TYPE_FACETS,
  type Availability,
  type CatalogCategory,
  type CatalogProduct,
  type FacetOption,
  type ProductType,
  type SortKey,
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

export const PRICE_STEP = 50;

export function createEmptyFilters(priceCeiling: number = PRICE_LIMITS.max): CatalogFilters {
  return { ...EMPTY_FILTERS, maxPrice: priceCeiling };
}

/** Tope del filtro de precio: el artículo más caro, redondeado a 500. */
export function priceCeilingOf(products: readonly CatalogProduct[]): number {
  const maxPrice = products.reduce((maximum, product) => Math.max(maximum, product.priceValue), 0);
  return Math.max(500, Math.ceil(maxPrice / 500) * 500);
}

/** Texto en minúsculas y sin tildes: "Camélidos" coincide con "camelidos". */
export function normalizeText(value: string): string {
  return value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

function matchesQuery(product: CatalogProduct, query: string): boolean {
  if (!query) return true;
  const haystack = normalizeText(`${product.name} ${product.description} ${product.categoryLabel}`);
  return query.split(/\s+/).every((word) => haystack.includes(word));
}

export function applyFilters(filters: CatalogFilters, products: readonly CatalogProduct[]): CatalogProduct[] {
  const query = normalizeText(filters.query);
  return products.filter((product) => {
    if (!matchesQuery(product, query)) return false;
    if (filters.categories.length > 0 && !filters.categories.includes(product.category)) return false;
    if (filters.availabilities.length > 0 && !filters.availabilities.includes(product.availability)) return false;
    if (filters.types.length > 0 && !filters.types.includes(product.type)) return false;
    return product.priceValue >= filters.minPrice && product.priceValue <= filters.maxPrice;
  });
}

export function applySort(products: readonly CatalogProduct[], sort: SortKey): CatalogProduct[] {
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

/**
 * Conteos de cada opción con los demás filtros aplicados, para que el número
 * indique cuántos resultados quedarían al marcarla.
 */
export interface CategoryOption {
  slug: string;
  name: string;
}

export function buildFacets(
  filters: CatalogFilters,
  products: readonly CatalogProduct[],
  knownCategories: readonly CategoryOption[] = [],
): {
  categories: FacetOption<CatalogCategory>[];
  availabilities: FacetOption<Availability>[];
  types: FacetOption<ProductType>[];
} {
  const forCategories = applyFilters({ ...filters, categories: [] }, products);
  const forAvailabilities = applyFilters({ ...filters, availabilities: [] }, products);
  const forTypes = applyFilters({ ...filters, types: [] }, products);

  // Categorías activas en su orden del panel; después, cualquier otra que traigan los artículos.
  const labels = new Map<string, string>();
  for (const category of knownCategories) labels.set(category.slug, category.name);
  const extras = [...new Map(products.map((product) => [product.category, product.categoryLabel])).entries()]
    .filter(([slug]) => !labels.has(slug))
    .sort((a, b) => a[1].localeCompare(b[1], "es"));
  for (const [slug, name] of extras) labels.set(slug, name);

  const categories = [...labels.entries()].map(([value, label]) => ({
    value,
    label,
    count: forCategories.filter((product) => product.category === value).length,
  }));

  const availabilities = AVAILABILITY_FACETS.map((facet) => ({
    ...facet,
    count: forAvailabilities.filter((product) => product.availability === facet.value).length,
  }));

  const types = TYPE_FACETS.map((facet) => ({
    ...facet,
    count: forTypes.filter((product) => product.type === facet.value).length,
  }));

  return { categories, availabilities, types };
}

export function activeFilterCount(filters: CatalogFilters, priceCeiling: number): number {
  return (
    (filters.query.trim() !== "" ? 1 : 0) +
    filters.categories.length +
    filters.availabilities.length +
    filters.types.length +
    (filters.minPrice !== PRICE_LIMITS.min || filters.maxPrice !== priceCeiling ? 1 : 0)
  );
}

/* ─── Sincronización con la URL ─────────────────────────────── */

const AVAILABILITY_VALUES = new Set<string>(AVAILABILITY_FACETS.map((facet) => facet.value));
const TYPE_VALUES = new Set<string>(TYPE_FACETS.map((facet) => facet.value));
const SORT_VALUES = new Set<string>(SORT_OPTIONS.map((option) => option.value));

function listParam(params: URLSearchParams, key: string): string[] {
  return (params.get(key) ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

function priceParam(params: URLSearchParams, key: string, fallback: number, ceiling: number): number {
  const raw = params.get(key);
  if (raw === null || raw.trim() === "") return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.min(ceiling, Math.max(PRICE_LIMITS.min, Math.round(value)));
}

/** Lee filtros y orden de la URL, descartando valores desconocidos. */
export function filtersFromParams(
  params: URLSearchParams,
  priceCeiling: number,
): { filters: CatalogFilters; sort: SortKey } {
  const minPrice = priceParam(params, "precio_min", PRICE_LIMITS.min, priceCeiling);
  const maxPrice = Math.max(minPrice, priceParam(params, "precio_max", priceCeiling, priceCeiling));
  const sortValue = params.get("orden") ?? "";
  return {
    filters: {
      query: params.get("q") ?? "",
      categories: listParam(params, "categoria"),
      availabilities: listParam(params, "disponibilidad").filter((value): value is Availability => AVAILABILITY_VALUES.has(value)),
      types: listParam(params, "tipo").filter((value): value is ProductType => TYPE_VALUES.has(value)),
      minPrice,
      maxPrice,
    },
    sort: SORT_VALUES.has(sortValue) ? (sortValue as SortKey) : "relevantes",
  };
}

/** Escribe en la URL solo los filtros activos, para compartir o volver atrás. */
export function filtersToParams(filters: CatalogFilters, sort: SortKey, priceCeiling: number): URLSearchParams {
  const params = new URLSearchParams();
  const query = filters.query.trim();
  if (query) params.set("q", query);
  if (filters.categories.length > 0) params.set("categoria", filters.categories.join(","));
  if (filters.availabilities.length > 0) params.set("disponibilidad", filters.availabilities.join(","));
  if (filters.types.length > 0) params.set("tipo", filters.types.join(","));
  if (filters.minPrice !== PRICE_LIMITS.min) params.set("precio_min", String(filters.minPrice));
  if (filters.maxPrice !== priceCeiling) params.set("precio_max", String(filters.maxPrice));
  if (sort !== "relevantes") params.set("orden", sort);
  return params;
}
