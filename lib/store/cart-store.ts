/**
 * Zustand store para el carrito de compras.
 * El carrito persiste solo IDs y cantidades; los datos del producto se
 * vuelven a consultar al servidor al abrir el carrito o el checkout.
 * Las reglas de cantidades viven en `lib/store/cart/cart-lines.ts`.
 */
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

import type { CatalogProduct } from "@/components/catalog/data";
import { api } from "@/lib/http";
import { parseCartLineKey } from "@/lib/checkout/stock-policy";
import {
  addToCart,
  productsInUse,
  removeFromCart,
  resolveCartLines,
  setCartQuantity,
  unavailableCartLines,
} from "./cart/cart-lines";
import type { CartLine, CartLineDetailed, PlacedOrder } from "./cart/types";

export { formatPEN } from "@/lib/currency";
export type * from "./cart/types";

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

const CART_VERSION = 3;
/** Estado de productos de un carrito vacío; función para no compartir el mismo array. */
const emptyProducts = (): Pick<CartState, "products" | "productsLoaded" | "productsError"> =>
  ({ products: [], productsLoaded: true, productsError: null });

async function fetchCartProducts(ids: readonly string[]): Promise<CatalogProduct[]> {
  const searchParams = new URLSearchParams();
  for (const id of ids) searchParams.append("id", id);
  return api.get("catalog/products", { searchParams, cache: "no-store" }).json<CatalogProduct[]>();
}

export const useCartStore = create<CartState & CartActions>()(
  persist(
    (set, get) => {
      /** Las acciones no hacen nada hasta leer el carrito guardado, para no pisarlo. */
      const whenHydrated = <A extends unknown[]>(action: (...args: A) => void) =>
        (...args: A) => { if (get().hasHydrated) action(...args); };

      return {
        rawLines: [],
        lastOrder: null,
        products: [],
        productsLoading: false,
        productsLoaded: false,
        productsError: null,
        hasHydrated: false,

        lines: () => resolveCartLines(get().rawLines, get().products),
        count: () => get().rawLines.reduce((total, line) => total + line.qty, 0),
        subtotal: () => get().lines().reduce((total, line) => total + line.lineTotal, 0),
        setHasHydrated: () => set({ hasHydrated: true }),

        refreshProducts: async () => {
          if (!get().hasHydrated) return;
          const ids = [...new Set(get().rawLines.map((line) => parseCartLineKey(line.id).productId))];
          if (ids.length === 0) {
            set({ ...emptyProducts(), productsLoading: false });
            return;
          }

          set({ productsLoading: true, productsLoaded: false, productsError: null });
          try {
            const products = await fetchCartProducts(ids);
            const currentLines = get().rawLines;
            const unique = [...new Map(products.map((product) => [product.id, product])).values()];
            set({ products: productsInUse(currentLines, unique), productsLoading: false, productsLoaded: true, productsError: null });
            // Si se añadieron artículos mientras se consultaba, vuelve a pedirlos.
            if (currentLines.some((line) => !ids.includes(parseCartLineKey(line.id).productId))) {
              await get().refreshProducts();
            }
          } catch {
            set({ productsLoading: false, productsLoaded: true, productsError: "No pudimos actualizar los artículos y precios del carrito." });
          }
        },

        add: whenHydrated((id: string, qty = 1) => set((state) => addToCart(state, id, qty) ?? state)),
        setQty: whenHydrated((id: string, qty: number) => set((state) => setCartQuantity(state, id, qty))),
        remove: whenHydrated((id: string) => set((state) => removeFromCart(state, id))),
        clear: whenHydrated(() => set({ ...emptyProducts(), rawLines: [] })),
        completeOrder: whenHydrated((order: PlacedOrder) => set({ ...emptyProducts(), lastOrder: order, rawLines: [] })),
      };
    },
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
  return {
    lines: store.lines(),
    rawLines: store.rawLines,
    unavailableLines: unavailableCartLines(store.rawLines, store.products),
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
