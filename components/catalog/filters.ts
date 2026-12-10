import { attributeKey } from "@/lib/catalog/storefront-attributes";
import {
  PRICE_LIMITS,
  SORT_OPTIONS,
  type CatalogCategory,
  type CatalogProduct,
  type FacetOption,
  type SortKey,
} from "./data";

/** Filtros por atributo del animal: se arman con los valores que traen los artículos. */
export const ATTRIBUTE_FILTERS = [
  { key: "species", param: "especie", title: "Especie", read: (product: CatalogProduct) => product.species },
  { key: "breeds", param: "raza", title: "Raza", read: (product: CatalogProduct) => product.breed },
  { key: "regions", param: "procedencia", title: "Región del proveedor", read: (product: CatalogProduct) => product.originRegion },
] as const;

export type AttributeFilterKey = (typeof ATTRIBUTE_FILTERS)[number]["key"];

export interface CatalogFilters extends Record<AttributeFilterKey, string[]> {
  query: string;
  categories: CatalogCategory[];
  minPrice: number;
  maxPrice: number;
}

export const EMPTY_FILTERS: CatalogFilters = {
  query: "",
  categories: [],
  species: [],
  breeds: [],
  regions: [],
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
  const attributes = ATTRIBUTE_FILTERS.map((filter) => filter.read(product) ?? "").join(" ");
  const haystack = normalizeText(`${product.name} ${product.description} ${product.categoryLabel} ${attributes}`);
  return query.split(/\s+/).every((word) => haystack.includes(word));
}

export function applyFilters(filters: CatalogFilters, products: readonly CatalogProduct[]): CatalogProduct[] {
  const query = normalizeText(filters.query);
  return products.filter((product) => {
    if (!matchesQuery(product, query)) return false;
    if (filters.categories.length > 0 && !filters.categories.includes(product.category)) return false;
    for (const filter of ATTRIBUTE_FILTERS) {
      const selected = filters[filter.key];
      if (selected.length === 0) continue;
      const value = filter.read(product);
      if (!value || !selected.includes(attributeKey(value))) return false;
    }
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

export interface AttributeFacetGroup {
  key: AttributeFilterKey;
  title: string;
  options: FacetOption<string>[];
}

/** Opciones de un atributo según los artículos, ordenadas alfabéticamente. */
function attributeFacet(
  filters: CatalogFilters,
  products: readonly CatalogProduct[],
  filter: (typeof ATTRIBUTE_FILTERS)[number],
): AttributeFacetGroup {
  const others = applyFilters({ ...filters, [filter.key]: [] }, products);
  const labels = new Map<string, string>();
  // Ofrece opciones que todavía pueden devolver resultados con los demás filtros.
  // Conserva también la selección actual para que siempre se pueda quitar.
  for (const product of others) {
    const value = filter.read(product);
    if (value && !labels.has(attributeKey(value))) labels.set(attributeKey(value), value);
  }
  for (const selected of filters[filter.key]) {
    const product = products.find((item) => {
      const value = filter.read(item);
      return value !== undefined && attributeKey(value) === selected;
    });
    const value = product ? filter.read(product) : undefined;
    if (value && !labels.has(selected)) labels.set(selected, value);
  }
  const options = [...labels.entries()]
    .map(([value, label]) => ({
      value,
      label,
      count: others.filter((product) => {
        const own = filter.read(product);
        return own !== undefined && attributeKey(own) === value;
      }).length,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, "es"));
  return { key: filter.key, title: filter.title, options };
}

export function buildFacets(
  filters: CatalogFilters,
  products: readonly CatalogProduct[],
  knownCategories: readonly CategoryOption[] = [],
): {
  categories: FacetOption<CatalogCategory>[];
  attributes: AttributeFacetGroup[];
} {
  const forCategories = applyFilters({ ...filters, categories: [] }, products);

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

  // Un atributo con una sola opción no ayuda a elegir: se oculta salvo que esté marcado.
  const attributes = ATTRIBUTE_FILTERS.map((filter) => attributeFacet(filters, products, filter)).filter(
    (group) => group.options.length > 1 || filters[group.key].length > 0,
  );

  return { categories, attributes };
}

export function activeFilterCount(filters: CatalogFilters, priceCeiling: number): number {
  return (
    (filters.query.trim() !== "" ? 1 : 0) +
    filters.categories.length +
    ATTRIBUTE_FILTERS.reduce((total, filter) => total + filters[filter.key].length, 0) +
    (filters.minPrice !== PRICE_LIMITS.min || filters.maxPrice !== priceCeiling ? 1 : 0)
  );
}

/* ─── Sincronización con la URL ─────────────────────────────── */

const ATTRIBUTE_VALUE = /^[a-z0-9-]{1,60}$/;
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
      species: listParam(params, "especie").filter((value) => ATTRIBUTE_VALUE.test(value)),
      breeds: listParam(params, "raza").filter((value) => ATTRIBUTE_VALUE.test(value)),
      regions: listParam(params, "procedencia").filter((value) => ATTRIBUTE_VALUE.test(value)),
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
  for (const filter of ATTRIBUTE_FILTERS) {
    if (filters[filter.key].length > 0) params.set(filter.param, filters[filter.key].join(","));
  }
  if (filters.minPrice !== PRICE_LIMITS.min) params.set("precio_min", String(filters.minPrice));
  if (filters.maxPrice !== priceCeiling) params.set("precio_max", String(filters.maxPrice));
  if (sort !== "relevantes") params.set("orden", sort);
  return params;
}
