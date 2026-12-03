import { describe, expect, it } from "vitest";

import { countItems, itemNoun, outOfStockLabel } from "./terminology";

describe("itemNoun", () => {
  it("llama ejemplares a los animales vivos", () => {
    expect(itemNoun("animal-vivo")).toBe("ejemplar");
    expect(itemNoun("animal-vivo", { plural: true, capitalize: true })).toBe("Ejemplares");
  });

  it("llama productos a los tipos retirados y a otros", () => {
    expect(itemNoun("lana-vellon")).toBe("producto");
    expect(itemNoun("fibra-procesada", { plural: true })).toBe("productos");
    expect(itemNoun("otros", { capitalize: true })).toBe("Producto");
  });

  it("usa artículo cuando no hay tipo (listas mixtas)", () => {
    expect(itemNoun(undefined)).toBe("artículo");
    expect(itemNoun(null, { plural: true })).toBe("artículos");
  });
});

describe("countItems", () => {
  it("pluraliza según la cantidad", () => {
    expect(countItems(1)).toBe("1 artículo");
    expect(countItems(3)).toBe("3 artículos");
    expect(countItems(2, "animal-vivo")).toBe("2 ejemplares");
    expect(countItems(0)).toBe("0 artículos");
  });
});

describe("outOfStockLabel", () => {
  it("adapta el aviso de existencias al tipo", () => {
    expect(outOfStockLabel("animal-vivo")).toBe("Ejemplar no disponible");
    expect(outOfStockLabel("lana-vellon")).toBe("Producto agotado");
    expect(outOfStockLabel(undefined)).toBe("Artículo agotado");
  });
});
