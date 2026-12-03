"use client";

import { useEffect, useState } from "react";
import type { StockProduct } from "@/lib/admin/inventory-stock";
import { api } from "@/lib/http";

interface InventorySummaryResponse {
  products: (Omit<StockProduct, "variants"> & { variants?: StockProduct["variants"] })[];
  minStock: number;
}

export interface InventorySummary {
  /** null mientras carga, si falló o si el usuario no tiene acceso. */
  products: StockProduct[] | null;
  minStock: number;
  loading: boolean;
  error: boolean;
}

/** Carga el resumen de inventario solo si `enabled` (permiso del módulo). */
export function useInventorySummary(enabled: boolean): InventorySummary {
  const [products, setProducts] = useState<StockProduct[] | null>(null);
  const [minStock, setMinStock] = useState(7);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    setProducts(null);
    setError(false);
    if (!enabled) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    api.get("admin/inventory").json<InventorySummaryResponse>()
      .then((data) => {
        if (cancelled) return;
        setProducts(data.products.map((product) => ({ ...product, variants: product.variants ?? [] })));
        setMinStock(data.minStock);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [enabled]);

  return { products, minStock, loading, error };
}
