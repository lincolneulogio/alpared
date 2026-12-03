"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAdmin, type StockMovement } from "@/components/admin";
import { requestErrorMessage } from "@/lib/admin/request-error";
import { api } from "@/lib/http";
import type { InventoryData, InventoryProduct, MovementPayload } from "./inventory-model";

const normalizeProducts = (products: InventoryData["products"]): InventoryProduct[] =>
  products.map((product) => ({ ...product, variants: product.variants ?? [] }));

/** Estado del inventario del panel: carga inicial, umbral de stock mínimo y registro de movimientos. */
export function useInventoryData() {
  const { log } = useAdmin();
  const [products, setProducts] = useState<InventoryProduct[]>([]);
  const [onDemandCount, setOnDemandCount] = useState(0);
  const [minStock, setMinStock] = useState(7);
  const [minStockDraft, setMinStockDraft] = useState("7");
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingThreshold, setSavingThreshold] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const savingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    api.get("admin/inventory").json<InventoryData>()
      .then((data) => {
        if (cancelled) return;
        setProducts(normalizeProducts(data.products));
        setOnDemandCount(data.onDemandCount);
        setMovements(data.movements);
        setMinStock(data.minStock);
        setMinStockDraft(String(data.minStock));
      })
      .catch(() => {
        if (!cancelled) setError("No se pudo cargar el inventario.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const saveMinStock = async () => {
    const value = Number(minStockDraft);
    if (!Number.isInteger(value) || value < 0 || value > 100_000) {
      setError("El mínimo de stock debe ser un entero entre 0 y 100000.");
      return;
    }
    setSavingThreshold(true);
    setError(null);
    try {
      const result = await api.patch("admin/inventory", { json: { minStock: value } }).json<{ minStock: number }>();
      setMinStock(result.minStock);
      setMinStockDraft(String(result.minStock));
      log(`Actualizó el umbral de stock mínimo a ${result.minStock}`, "Inventario");
    } catch (requestError) {
      setError(await requestErrorMessage(requestError, "No se pudo guardar el mínimo de stock."));
    } finally {
      setSavingThreshold(false);
    }
  };

  const registerMovement = useCallback(async (movement: MovementPayload): Promise<boolean> => {
    if (savingRef.current) return false;
    savingRef.current = true;
    setSaving(true);
    setError(null);
    try {
      const result = await api.post("admin/inventory", { json: movement }).json<{
        product: InventoryProduct;
        movement: StockMovement;
      }>();
      setProducts((current) => current.map((product) => product.id === result.product.id ? { ...result.product, variants: result.product.variants ?? [] } : product));
      setMovements((current) => [result.movement, ...current].slice(0, 100));
      return true;
    } catch (requestError) {
      setError(await requestErrorMessage(requestError, "No se pudo registrar el movimiento."));
      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }, []);

  return {
    log, products, setProducts, onDemandCount, minStock, minStockDraft, setMinStockDraft, movements,
    loading, saving, savingThreshold, error, savingRef, saveMinStock, registerMovement,
  };
}
