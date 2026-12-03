import { jsonInit, noStore, requestJson } from "@/lib/admin/client-request";
import type { Category, Supplier } from "./types";

export const PRODUCTS_ENDPOINT = "/api/admin/catalog/products";

export function patchProduct(body: unknown, fallback: string): Promise<unknown> {
  return requestJson<unknown>(PRODUCTS_ENDPOINT, jsonInit("PATCH", body), fallback);
}

/** Carga en paralelo el recurso principal junto con categorías y proveedores. */
export async function loadWithReferences<T>(
  main: Promise<T>,
): Promise<{ main: T; categories: Category[]; suppliers: Supplier[] }> {
  const [resolved, categories, suppliers] = await Promise.all([
    main,
    requestJson<Category[]>("/api/admin/catalog/categories", noStore, "No se pudieron cargar las categorías"),
    requestJson<Supplier[]>("/api/admin/suppliers", noStore, "No se pudieron cargar los proveedores"),
  ]);
  return { main: resolved, categories, suppliers };
}
