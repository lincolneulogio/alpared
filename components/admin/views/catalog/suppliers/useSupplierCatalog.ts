"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { HttpError, noStore, requestJson } from "@/lib/admin/client-request";
import { PRODUCTS_ENDPOINT } from "../productApi";
import type { Category, Product } from "../types";

/** Artículos y categorías del catálogo; solo se cargan si hay acceso al módulo. */
export function useSupplierCatalog(canProducts: boolean) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (): Promise<void> => {
    if (!canProducts) return;
    setLoading(true);
    try {
      const [productData, categoryData] = await Promise.all([
        requestJson<Product[]>(PRODUCTS_ENDPOINT, noStore, "No se pudieron cargar los artículos."),
        requestJson<Category[]>("/api/admin/catalog/categories", noStore, "No se pudieron cargar las categorías."),
      ]);
      setProducts(Array.isArray(productData) ? productData : []);
      setCategories(Array.isArray(categoryData) ? categoryData : []);
    } catch (cause) {
      toast.error(cause instanceof HttpError ? cause.message : "Error al cargar datos.");
    } finally {
      setLoading(false);
    }
  }, [canProducts]);

  return { products, setProducts, categories, loading, load };
}
