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
  product({ id: "a", name: "Carnero Corriedale", category: "ovinos", categoryLabel: "Ovinos", priceValue: 800, species: "Ovino", breed: "Corriedale", originRegion: "Puno" }),
  product({ id: "b", name: "Alpaca macho", category: "camelidos", categoryLabel: "Camélidos", priceValue: 1500, species: "Alpaca", breed: "Huacaya", originRegion: "Pasco" }),
  product({ id: "c", name: "Borrego joven", category: "ovinos", categoryLabel: "Ovinos", priceValue: 120, species: "Ovino", breed: "Corriedale" }),
];

describe("catalog filters", () => {
  it("returns everything with empty filters", () => {
    expect(applyFilters(createEmptyFilters(2000), products)).toHaveLength(3);
  });

  it("searches ignoring accents and case, word by word", () => {
    const filters = { ...createEmptyFilters(2000), query: "camelidos HUACAYA" };
    expect(applyFilters(filters, products).map((p) => p.id)).toEqual(["b"]);
  });

  it("searches breed and origin region too", () => {
    expect(applyFilters({ ...createEmptyFilters(2000), query: "pasco" }, products).map((p) => p.id)).toEqual(["b"]);
  });

  it("combines category, breed, region and price", () => {
    const filters = {
      ...createEmptyFilters(2000),
      categories: ["ovinos"],
      breeds: ["corriedale"],
      regions: ["puno"],
      minPrice: 500,
      maxPrice: 1000,
    };
    expect(applyFilters(filters, products).map((p) => p.id)).toEqual(["a"]);
  });

  it("excludes articles without the attribute when it is filtered", () => {
    const filters = { ...createEmptyFilters(2000), regions: ["puno", "pasco"] };
    expect(applyFilters(filters, products).map((p) => p.id)).toEqual(["a", "b"]);
  });

  it("sorts by price and name", () => {
    expect(applySort(products, "precio-menor").map((p) => p.id)).toEqual(["c", "a", "b"]);
    expect(applySort(products, "precio-mayor").map((p) => p.id)).toEqual(["b", "a", "c"]);
    expect(applySort(products, "nombre-az").map((p) => p.id)).toEqual(["b", "c", "a"]);
  });

  it("counts each facet with the other filters applied", () => {
    const facets = buildFacets({ ...createEmptyFilters(2000), species: ["ovino"] }, products);
    expect(facets.categories).toEqual([
      { value: "camelidos", label: "Camélidos", count: 0 },
      { value: "ovinos", label: "Ovinos", count: 2 },
    ]);
    // La especie no se filtra a sí misma.
    const species = facets.attributes.find((group) => group.key === "species");
    expect(species?.options).toEqual([
      { value: "alpaca", label: "Alpaca", count: 1 },
      { value: "ovino", label: "Ovino", count: 2 },
    ]);
  });

  it("hides attributes with a single option unless one is selected", () => {
    const single = [products[0], products[2]];
    expect(buildFacets(createEmptyFilters(2000), single).attributes).toEqual([]);
    const selected = buildFacets({ ...createEmptyFilters(2000), breeds: ["corriedale"] }, single).attributes;
    expect(selected.map((group) => group.key)).toEqual(["breeds"]);
  });

  it("lists active categories without articles in panel order", () => {
    const facets = buildFacets(createEmptyFilters(2000), [], [
      { slug: "ovinos", name: "Ovinos" },
      { slug: "camelidos", name: "Camélidos" },
    ]);
    expect(facets.categories).toEqual([
      { value: "ovinos", label: "Ovinos", count: 0 },
      { value: "camelidos", label: "Camélidos", count: 0 },
    ]);
    expect(facets.attributes).toEqual([]);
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
      breeds: ["huacaya", "suri"],
      minPrice: 100,
      maxPrice: 1500,
    };
    const params = filtersToParams(filters, "precio-menor", 2000);
    expect(params.toString()).toBe(
      "q=huacaya&categoria=camelidos%2Covinos&raza=huacaya%2Csuri&precio_min=100&precio_max=1500&orden=precio-menor",
    );
    expect(filtersFromParams(params, 2000)).toEqual({ filters, sort: "precio-menor" });
  });

  it("writes nothing for default filters", () => {
    expect(filtersToParams(createEmptyFilters(2000), "relevantes", 2000).toString()).toBe("");
  });

  it("drops unknown values and clamps prices", () => {
    const params = new URLSearchParams("procedencia=puno,<script>,Puno&disponibilidad=disponible&orden=raro&precio_min=900&precio_max=100&precio_max=abc");
    const { filters, sort } = filtersFromParams(params, 2000);
    expect(filters.regions).toEqual(["puno"]);
    expect(filters).not.toHaveProperty("availabilities");
    expect(sort).toBe("relevantes");
    expect(filters.minPrice).toBe(900);
    expect(filters.maxPrice).toBe(900);
  });
});
