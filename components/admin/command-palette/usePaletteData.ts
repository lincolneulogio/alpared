"use client";

import { useQuery } from "@tanstack/react-query";

import { useAccountOrders } from "@/lib/store/account-store";
import { useAdminModuleAccess } from "../AdminAccessProvider";

export interface ProductQuickItem {
  id: string;
  name: string;
  categoryName: string;
  priceCents: number;
  stock: number;
  type: string;
}

export interface CategoryQuickItem {
  id: string;
  name: string;
  slug: string;
}

const LOW_STOCK_THRESHOLD = 5;

async function fetchList<T>(url: string): Promise<T[]> {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) return [];
  const data: unknown = await response.json();
  return Array.isArray(data) ? (data as T[]) : [];
}

/**
 * Datos de búsqueda de la paleta. Cada consulta solo se lanza si el usuario
 * tiene el módulo correspondiente, así no hay peticiones condenadas a 403.
 */
export function usePaletteData(open: boolean) {
  const canOrders = useAdminModuleAccess("orders");
  const canProducts = useAdminModuleAccess("products");
  const canCategories = useAdminModuleAccess("categories");
  const canInventory = useAdminModuleAccess("inventory");

  const { orders = [] } = useAccountOrders({ enabled: open && canOrders });

  const { data: products = [] } = useQuery({
    queryKey: ["admin", "catalog", "products", "quick"],
    queryFn: () => fetchList<ProductQuickItem>("/api/admin/catalog/products"),
    enabled: open && canProducts,
    staleTime: 60_000,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["admin", "catalog", "categories", "quick"],
    queryFn: () => fetchList<CategoryQuickItem>("/api/admin/catalog/categories"),
    enabled: open && canCategories,
    staleTime: 120_000,
  });

  return {
    orders: canOrders ? orders.slice(0, 10) : [],
    products: canProducts ? products.slice(0, 12) : [],
    categories: canCategories ? categories : [],
    lowStock: canProducts && canInventory
      ? products.filter((product) => product.stock <= LOW_STOCK_THRESHOLD).slice(0, 5)
      : [],
  };
}
