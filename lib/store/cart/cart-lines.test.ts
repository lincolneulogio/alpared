import { describe, expect, it } from "vitest";

import type { CatalogProduct } from "@/components/catalog/data";
import {
  addToCart,
  removeFromCart,
  resolveCartLines,
  setCartQuantity,
  unavailableCartLines,
  type CartSnapshot,
} from "@/lib/store/cart/cart-lines";

function product(overrides: Partial<CatalogProduct> = {}): CatalogProduct {
  return {
    id: "ovino", name: "Ovino", description: "", category: "ovinos", categoryLabel: "Ovinos",
    price: "S/ 500.00", priceValue: 500, stock: 5, availability: "disponible", availabilityLabel: "Disponible",
    type: "animal-vivo", imageSrc: "/x.jpg", href: "/catalogo/ovino",
    ...overrides,
  };
}

const withVariants = product({
  id: "alpaca", name: "Alpaca", priceValue: 800,
  variants: [
    { id: "macho", sku: "A-M", name: "Macho", price: "S/ 900.00", priceValue: 900, stock: 2 },
    { id: "hembra", sku: "A-H", name: "Hembra", price: "", priceValue: 0, stock: 0 },
  ],
});

const snapshot = (overrides: Partial<CartSnapshot> = {}): CartSnapshot => ({
  rawLines: [], products: [product(), withVariants], productsLoaded: true, ...overrides,
});

describe("resolveCartLines", () => {
  it("usa el precio y el nombre de la variante, o el del producto si la variante no tiene precio", () => {
    const lines = resolveCartLines([{ id: "alpaca::macho", qty: 2 }, { id: "alpaca::hembra", qty: 1 }], [withVariants]);
    expect(lines.map(({ product: item, lineTotal }) => [item.name, lineTotal])).toEqual([
      ["Alpaca · Macho", 1_800],
      ["Alpaca · Hembra", 800],
    ]);
  });

  it("omite líneas de productos o variantes que ya no existen", () => {
    expect(resolveCartLines([{ id: "otro", qty: 1 }, { id: "alpaca::x", qty: 1 }], [withVariants])).toEqual([]);
  });
});

describe("addToCart", () => {
  it("suma a la línea existente sin pasar el stock", () => {
    const next = addToCart(snapshot({ rawLines: [{ id: "ovino", qty: 4 }] }), "ovino", 3);
    expect(next?.rawLines).toEqual([{ id: "ovino", qty: 5 }]);
  });

  it("marca los productos para recargar si el artículo nuevo no está cargado", () => {
    const next = addToCart(snapshot({ products: [] }), "nuevo", 2);
    expect(next).toEqual({ rawLines: [{ id: "nuevo", qty: 2 }], productsLoaded: false });
  });

  it("no agrega una variante sin stock", () => {
    expect(addToCart(snapshot(), "alpaca::hembra", 1)).toBeNull();
  });
});

describe("setCartQuantity y removeFromCart", () => {
  it("elimina la línea con cantidad 0 y descarta el producto que ya no se usa", () => {
    const next = setCartQuantity(snapshot({ rawLines: [{ id: "ovino", qty: 2 }] }), "ovino", 0);
    expect(next.rawLines).toEqual([]);
    expect(next.products.map(({ id }) => id)).toEqual([]);
  });

  it("conserva el producto si otra variante sigue en el carrito", () => {
    const state = snapshot({ rawLines: [{ id: "alpaca::macho", qty: 1 }, { id: "alpaca::hembra", qty: 1 }] });
    const next = removeFromCart(state, "alpaca::hembra");
    expect(next.rawLines).toEqual([{ id: "alpaca::macho", qty: 1 }]);
    expect(next.products.map(({ id }) => id)).toEqual(["alpaca"]);
  });
});

describe("unavailableCartLines", () => {
  it("sugiere la cantidad válida o 0 si ya no se puede comprar", () => {
    const lines = [
      { id: "ovino", qty: 9 },
      { id: "alpaca::hembra", qty: 1 },
      { id: "alpaca", qty: 1 },
      { id: "borrado", qty: 1 },
    ];
    expect(unavailableCartLines(lines, [product(), withVariants]).map(({ id, suggestedQty }) => [id, suggestedQty])).toEqual([
      ["ovino", 5],
      ["alpaca::hembra", 0],
      ["alpaca", undefined],
      ["borrado", undefined],
    ]);
  });
});
