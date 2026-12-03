/**
 * Zustand store para el carrito de compras.
 * El carrito persiste solo IDs y cantidades; los datos del producto se
 * vuelven a consultar al servidor al abrir el carrito o el checkout.
 */
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

import type { CatalogProduct } from "@/components/catalog/data";
import { api } from "@/lib/http";
import { formatPEN } from "@/lib/currency";
import { clampCartQuantity, orderQuantityRange, parseCartLineKey } from "@/lib/checkout/stock-policy";

export { formatPEN } from "@/lib/currency";


/* ─── Tipos ──────────────────────────────────────────────────── */
export interface CartLine {
  id: string;
  qty: number;
}

export interface CartLineDetailed extends CartLine {
  product: CatalogProduct;
  lineTotal: number;
}

export interface BuyerInfo {
  name: string;
  email: string;
  phone: string;
  dni: string;
}

export interface ShippingInfo {
  department: string;
  province: string;
  district: string;
  address: string;
  method: "nacional" | "recojo";
}

export type PaymentMethod = "yape" | "transferencia" | "efectivo" | "tarjeta";

export interface PlacedOrder {
  id: string;
  accessToken: string;
  number: string;
  date: string;
  lines: CartLineDetailed[];
  subtotal: number;
  shippingCost: number;
  total: number;
  buyer: BuyerInfo;
  shipping: ShippingInfo;
  payment: PaymentMethod;
  paymentReference: string | null;
  paymentStatus: "pendiente";
}

interface CartState {
  rawLines: CartLine[];
  lastOrder: PlacedOrder | null;
  products: CatalogProduct[];
  productsLoading: boolean;
  productsLoaded: boolean;
  productsError: string | null;
  hasHydrated: boolean;
}

interface CartActions {
  lines: () => CartLineDetailed[];
  count: () => number;
  subtotal: () => number;
  refreshProducts: () => Promise<void>;
  setHasHydrated: () => void;
  add: (id: string, qty?: number) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  completeOrder: (order: PlacedOrder) => void;
}

function resolve(lines: CartLine[], products: CatalogProduct[]): CartLineDetailed[] {
  const productsById = new Map(products.map((product) => [product.id, product]));

  return lines.flatMap((line) => {
    const { productId, variantId } = parseCartLineKey(line.id);
    const product = productsById.get(productId);
    if (!product) return [];
    const variant = variantId ? product.variants?.find((item) => item.id === variantId) : undefined;
    if (variantId && !variant) return [];
    const priceValue = variant && variant.priceValue > 0 ? variant.priceValue : product.priceValue;
    const stock = variant ? variant.stock : product.stock;
    const named = variant ? { ...product, name: `${product.name} · ${variant.name}`, priceValue, price: formatPEN(priceValue), stock } : { ...product, stock };
    return [{ ...line, product: named, lineTotal: priceValue * line.qty }];
  });
}

function quantityLimit(lines: CatalogProduct[], lineId: string, requested: number): number {
  const { productId, variantId } = parseCartLineKey(lineId);
  const product = lines.find((item) => item.id === productId);
  if (!product) return clampCartQuantity(requested, undefined, "bajo-pedido");
  const variant = variantId ? product.variants?.find((item) => item.id === variantId) : undefined;
  return clampCartQuantity(
    requested,
    variant ? variant.stock : product.stock,
    product.availability,
    product.minOrderQuantity,
  );
}

const CART_VERSION = 3;

export const useCartStore = create<CartState & CartActions>()(
  persist(
    (set, get) => ({
      rawLines: [],
      lastOrder: null,
      products: [],
      productsLoading: false,
      productsLoaded: false,
      productsError: null,
      hasHydrated: false,

      lines: () => resolve(get().rawLines, get().products),
      count: () => get().rawLines.reduce((total, line) => total + line.qty, 0),
      subtotal: () => resolve(get().rawLines, get().products).reduce((total, line) => total + line.lineTotal, 0),
      setHasHydrated: () => set({ hasHydrated: true }),

      refreshProducts: async () => {
        if (!get().hasHydrated) return;

        const ids = [...new Set(get().rawLines.map((line) => parseCartLineKey(line.id).productId))];
        if (ids.length === 0) {
          set({ products: [], productsLoading: false, productsLoaded: true, productsError: null });
          return;
        }

        set({ productsLoading: true, productsLoaded: false, productsError: null });
        try {
          const searchParams = new URLSearchParams();
          for (const id of ids) searchParams.append("id", id);

          const products = await api
            .get("catalog/products", { searchParams, cache: "no-store" })
            .json<CatalogProduct[]>();

          const currentLines = get().rawLines;
          const currentIds = new Set(currentLines.map((line) => parseCartLineKey(line.id).productId));
          const productsById = new Map(products.map((product) => [product.id, product]));

          set({
            products: [...productsById.values()].filter((product) => currentIds.has(product.id)),
            productsLoading: false,
            productsLoaded: true,
            productsError: null,
          });

          if (currentLines.some((line) => !ids.includes(parseCartLineKey(line.id).productId))) {
            await get().refreshProducts();
          }
        } catch {
          set({
            productsLoading: false,
            productsLoaded: true,
            productsError: "No pudimos actualizar los artículos y precios del carrito.",
          });
        }
      },

      add: (id, qty = 1) => {
        if (!get().hasHydrated) return;

        set((state) => {
          const safeQty = Math.max(1, Math.min(10000, Math.floor(qty)));
          const found = state.rawLines.find((line) => line.id === id);
          const productId = parseCartLineKey(id).productId;
          const alreadyLoaded = state.products.some((product) => product.id === productId);
          if (found) {
            const nextQty = quantityLimit(state.products, id, found.qty + safeQty);
            if (nextQty === 0) {
              return {
                rawLines: state.rawLines.filter((line) => line.id !== id),
                products: state.products.filter((product) => product.id !== productId),
              };
            }
            return {
              rawLines: state.rawLines.map((line) =>
                line.id === id ? { ...line, qty: nextQty } : line,
              ),
              productsLoaded: state.productsLoaded && alreadyLoaded,
            };
          }
          const nextQty = quantityLimit(state.products, id, safeQty);
          if (nextQty === 0) return state;
          return {
            rawLines: [...state.rawLines, { id, qty: nextQty }],
            productsLoaded: state.productsLoaded && alreadyLoaded,
          };
        });
      },

      setQty: (id, qty) => {
        if (!get().hasHydrated) return;

        set((state) => {
          const nextQty = quantityLimit(state.products, id, qty);
          const rawLines = nextQty <= 0
            ? state.rawLines.filter((line) => line.id !== id)
            : state.rawLines.map((line) =>
                line.id === id ? { ...line, qty: nextQty } : line,
              );
          const currentIds = new Set(rawLines.map((line) => parseCartLineKey(line.id).productId));
          return {
            rawLines,
            products: state.products.filter((product) => currentIds.has(product.id)),
          };
        });
      },

      remove: (id) => {
        if (!get().hasHydrated) return;
        const productId = parseCartLineKey(id).productId;

        set((state) => ({
          rawLines: state.rawLines.filter((line) => line.id !== id),
          products: state.products.filter((product) =>
            product.id !== productId
            || state.rawLines.some((line) => line.id !== id && parseCartLineKey(line.id).productId === productId),
          ),
        }));
      },
      clear: () => {
        if (!get().hasHydrated) return;
        set({ rawLines: [], products: [], productsLoaded: true, productsError: null });
      },
      completeOrder: (order) => {
        if (!get().hasHydrated) return;
        set({ lastOrder: order, rawLines: [], products: [], productsLoaded: true, productsError: null });
      },
    }),
    {
      name: "pp-cart-store",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: CART_VERSION,
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated();
      },
      migrate(persistedState, fromVersion) {
        const persisted = persistedState as Partial<CartState>;
        return {
          rawLines: fromVersion < 1 ? [] : persisted.rawLines ?? [],
          lastOrder: null,
          products: [],
          productsLoading: false,
          productsLoaded: false,
          productsError: null,
          hasHydrated: false,
        } as CartState;
      },
      partialize: (state) => ({ rawLines: state.rawLines }),
    },
  ),
);

/** Compatibilidad: hook con la misma interfaz que CartContext para migración gradual */
export function useCart() {
  const store = useCartStore();
  const productsById = new Map(store.products.map((product) => [product.id, product]));
  const unavailableLines: { id: string; qty: number; product?: CatalogProduct; suggestedQty?: number }[] = store.rawLines.flatMap((line) => {
    const { productId, variantId } = parseCartLineKey(line.id);
    const product = productsById.get(productId);
    if (!product) return [{ id: line.id, qty: line.qty }];
    const variant = variantId ? product.variants?.find((item) => item.id === variantId) : undefined;
    if ((variantId && !variant) || (!variantId && product.variants?.length)) return [{ id: line.id, qty: line.qty, product }];
    const stock = variant ? variant.stock : product.stock;
    const range = orderQuantityRange(stock, product.availability, product.minOrderQuantity);
    if (!range.purchasable) return [{ id: line.id, qty: line.qty, product, suggestedQty: 0 }];
    if (line.qty > range.max) return [{ id: line.id, qty: line.qty, product, suggestedQty: range.max }];
    if (line.qty < range.min) return [{ id: line.id, qty: line.qty, product, suggestedQty: range.min }];
    return [];
  });

  return {
    lines: store.lines(),
    rawLines: store.rawLines,
    unavailableLines,
    count: store.count(),
    subtotal: store.subtotal(),
    productsLoading: store.productsLoading,
    productsLoaded: store.productsLoaded,
    productsError: store.productsError,
    hasHydrated: store.hasHydrated,
    refreshProducts: store.refreshProducts,
    add: store.add,
    setQty: store.setQty,
    remove: store.remove,
    clear: store.clear,
    lastOrder: store.lastOrder,
    completeOrder: store.completeOrder,
  };
}
