import { describe, expect, it } from "vitest";

import type { CatalogProduct } from "./data";
import {
  activeFilterCount,
  applyFilters,
  applySort,
  buildFacets,
  createEmptyFilters,
  filtersFromParams,
  filtersToParams,
  priceCeilingOf,
} from "./filters";

function product(overrides: Partial<CatalogProduct>): CatalogProduct {
  return {
    id: "p",
    name: "Producto",
    description: "",
    category: "ovinos",
    categoryLabel: "Ovinos",
    price: "S/ 0.00",
    priceValue: 0,
    availability: "bajo-pedido",
    availabilityLabel: "Bajo pedido",
    type: "animal-vivo",
    imageSrc: "/x.jpg",
    href: "/catalogo/p",
    ...overrides,
  };
}

const products = [
  product({ id: "a", name: "Carnero Corriedale", category: "ovinos", categoryLabel: "Ovinos", priceValue: 800, availability: "disponible" }),
  product({ id: "b", name: "Huacaya macho", category: "camelidos", categoryLabel: "Camélidos", priceValue: 1500 }),
  product({ id: "c", name: "Kit de esquila", category: "ovinos", categoryLabel: "Ovinos", priceValue: 120, type: "otros", availability: "disponible" }),
];

describe("catalog filters", () => {
  it("returns everything with empty filters", () => {
    expect(applyFilters(createEmptyFilters(2000), products)).toHaveLength(3);
  });

  it("searches ignoring accents and case, word by word", () => {
    const filters = { ...createEmptyFilters(2000), query: "camelidos HUACAYA" };
    expect(applyFilters(filters, products).map((p) => p.id)).toEqual(["b"]);
  });

  it("combines category, availability, type and price", () => {
    const filters = {
      ...createEmptyFilters(2000),
      categories: ["ovinos"],
      availabilities: ["disponible" as const],
      types: ["animal-vivo" as const],
      minPrice: 500,
      maxPrice: 1000,
    };
    expect(applyFilters(filters, products).map((p) => p.id)).toEqual(["a"]);
  });

  it("sorts by price and name", () => {
    expect(applySort(products, "precio-menor").map((p) => p.id)).toEqual(["c", "a", "b"]);
    expect(applySort(products, "precio-mayor").map((p) => p.id)).toEqual(["b", "a", "c"]);
    expect(applySort(products, "nombre-az").map((p) => p.id)).toEqual(["a", "b", "c"]);
  });

  it("counts each facet with the other filters applied", () => {
    const facets = buildFacets({ ...createEmptyFilters(2000), availabilities: ["disponible"] }, products);
    expect(facets.categories).toEqual([
      { value: "camelidos", label: "Camélidos", count: 0 },
      { value: "ovinos", label: "Ovinos", count: 2 },
    ]);
    // La disponibilidad no se filtra a sí misma.
    expect(facets.availabilities.map((f) => f.count)).toEqual([2, 1]);
  });

  it("lists active categories without articles in panel order, and every type", () => {
    const facets = buildFacets(createEmptyFilters(2000), [], [
      { slug: "ovinos", name: "Ovinos" },
      { slug: "camelidos", name: "Camélidos" },
    ]);
    expect(facets.categories).toEqual([
      { value: "ovinos", label: "Ovinos", count: 0 },
      { value: "camelidos", label: "Camélidos", count: 0 },
    ]);
    expect(facets.types.map((f) => f.value)).toEqual(["animal-vivo", "otros"]);
  });

  it("rounds the price ceiling up to 500", () => {
    expect(priceCeilingOf(products)).toBe(1500);
    expect(priceCeilingOf([])).toBe(500);
  });

  it("counts active filters", () => {
    expect(activeFilterCount(createEmptyFilters(2000), 2000)).toBe(0);
    expect(activeFilterCount({ ...createEmptyFilters(2000), categories: ["ovinos"], maxPrice: 1000 }, 2000)).toBe(2);
  });
});

describe("catalog filters in the URL", () => {
  it("round-trips active filters", () => {
    const filters = {
      ...createEmptyFilters(2000),
      query: "huacaya",
      categories: ["camelidos", "ovinos"],
      availabilities: ["disponible" as const],
      minPrice: 100,
      maxPrice: 1500,
    };
    const params = filtersToParams(filters, "precio-menor", 2000);
    expect(params.toString()).toBe(
      "q=huacaya&categoria=camelidos%2Covinos&disponibilidad=disponible&precio_min=100&precio_max=1500&orden=precio-menor",
    );
    expect(filtersFromParams(params, 2000)).toEqual({ filters, sort: "precio-menor" });
  });

  it("writes nothing for default filters", () => {
    expect(filtersToParams(createEmptyFilters(2000), "relevantes", 2000).toString()).toBe("");
  });

  it("drops unknown values and clamps prices", () => {
    const params = new URLSearchParams("disponibilidad=x,disponible&tipo=lana-vellon&orden=raro&precio_min=900&precio_max=100&precio_max=abc");
    const { filters, sort } = filtersFromParams(params, 2000);
    expect(filters.availabilities).toEqual(["disponible"]);
    expect(filters.types).toEqual([]);
    expect(sort).toBe("relevantes");
    expect(filters.minPrice).toBe(900);
    expect(filters.maxPrice).toBe(900);
  });
});
