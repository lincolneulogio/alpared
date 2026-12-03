"use client";

import { useCallback, useEffect, useRef, type Dispatch, type RefObject, type SetStateAction } from "react";
import { applyDelta, lineKey, linesOf, type InventoryProduct, type MovementPayload, type MoveType } from "./inventory-model";

interface QuickAdjustOptions {
  products: InventoryProduct[];
  setProducts: Dispatch<SetStateAction<InventoryProduct[]>>;
  registerMovement: (movement: MovementPayload) => Promise<boolean>;
  savingRef: RefObject<boolean>;
}

/**
 * Ajuste rápido (+1 / -1): aplica el cambio al instante en pantalla y agrupa
 * los movimientos pendientes en una sola petición tras 800 ms; si falla, revierte.
 */
export function useQuickAdjust({ products, setProducts, registerMovement, savingRef }: QuickAdjustOptions) {
  const pendingRef = useRef<Map<string, number>>(new Map());
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
  }, []);

  return useCallback((productId: string, variantId: string | null, direction: 1 | -1) => {
    const product = products.find((item) => item.id === productId);
    const line = product ? linesOf(product).find((item) => item.variantId === variantId) : undefined;
    if (!product || !line?.adjustable || savingRef.current || (direction < 0 && line.stock === 0)) return;

    setProducts((current) => applyDelta(current, productId, variantId, direction));
    const key = lineKey(productId, variantId);
    pendingRef.current.set(key, (pendingRef.current.get(key) ?? 0) + direction);

    if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
    flushTimerRef.current = setTimeout(() => {
      flushTimerRef.current = null;
      const flush = async () => {
        if (savingRef.current) {
          flushTimerRef.current = setTimeout(() => {
            flushTimerRef.current = null;
            void flush();
          }, 100);
          return;
        }

        const pending = [...pendingRef.current.entries()];
        pendingRef.current.clear();
        for (const [pendingKey, delta] of pending) {
          if (delta === 0) continue;
          const [pendingProductId, pendingVariantId] = pendingKey.split("\u0000");
          const type: MoveType = delta > 0 ? "entrada" : "salida";
          const saved = await registerMovement({
            productId: pendingProductId ?? "",
            ...(pendingVariantId ? { variantId: pendingVariantId } : {}),
            type,
            quantity: Math.abs(delta),
            reason: "Ajuste rápido",
          });
          if (!saved) {
            setProducts((current) => applyDelta(current, pendingProductId ?? "", pendingVariantId ?? null, -delta));
          }
        }
      };
      void flush();
    }, 800);
  }, [products, registerMovement, savingRef, setProducts]);
}
