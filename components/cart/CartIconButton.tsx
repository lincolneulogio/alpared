"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ShoppingCart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/lib/store/cart-store";
import { cartButtonState } from "./cart-button-state";

/** Tiempo en que el botón recién usado ignora clics, para que un doble clic no deshaga la acción. */
const SETTLE_MS = 1200;

interface CartIconButtonProps {
  lineKey: string;
  qty: number;
  round?: boolean;
  productName?: string;
  label?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * Botón compacto de las tarjetas. Estados: agregar → recién agregado → en el carrito
 * (con cantidad) → al pasar el cursor o enfocar, quitar del carrito con opción de deshacer.
 */
export function CartIconButton({ lineKey, qty, round = false, productName, label, disabled = false, className }: CartIconButtonProps) {
  const hasHydrated = useCartStore((state) => state.hasHydrated);
  const inCartQty = useCartStore((state) => state.rawLines.find((line) => line.id === lineKey)?.qty ?? 0);
  const add = useCartStore((state) => state.add);
  const remove = useCartStore((state) => state.remove);
  const [settling, setSettling] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const inCart = hasHydrated && inCartQty > 0;
  const state = cartButtonState({ hasHydrated, inCartQty, disabled, settling });
  const name = productName ? ` ${productName}` : "";
  const addLabel = label ?? `Agregar${name} al carrito`;
  const removeLabel = `Quitar${name} del carrito (${inCartQty} en el carrito)`;

  const settle = () => {
    setSettling(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSettling(false), SETTLE_MS);
  };

  const handleRemove = () => {
    const removedQty = inCartQty;
    remove(lineKey);
    toast(`${productName ?? "Artículo"} quitado del carrito`, {
      action: { label: "Deshacer", onClick: () => add(lineKey, removedQty) },
    });
  };

  const handleClick = () => {
    if (state === "added" || state === "loading") return;
    if (state === "in-cart") return handleRemove();
    if (state === "disabled") return;
    add(lineKey, qty);
    settle();
    toast.success("Agregado al carrito", { description: qty > 1 ? `Cantidad: ${qty}` : undefined });
  };

  const isRemovable = state === "in-cart";
  const ariaLabel = isRemovable ? removeLabel : state === "added" ? `${productName ?? "Artículo"} en el carrito` : addLabel;
  const title = state === "loading" ? "Cargando carrito" : state === "disabled" ? "No disponible" : isRemovable ? "Quitar del carrito" : state === "added" ? "¡Agregado!" : addLabel;

  return (
    <motion.button
      type="button"
      whileTap={state === "idle" || isRemovable ? { scale: 0.92 } : undefined}
      onClick={handleClick}
      onMouseLeave={() => setSettling(false)}
      disabled={state === "loading" || state === "disabled"}
      aria-label={ariaLabel}
      title={title}
      className={cn(
        "group relative flex shrink-0 items-center justify-center border transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        round ? "h-9 w-9 rounded-full" : "h-8 w-8 rounded-md",
        (state === "idle" || state === "loading" || state === "disabled") &&
          "border-accent/60 text-[#b97f0a] hover:bg-accent hover:text-white dark:text-[#d5ad62]",
        (state === "added" || isRemovable) && "border-[#1a7f4b] bg-[#1a7f4b] text-white",
        isRemovable && "hover:border-red-600 hover:bg-red-600 focus-visible:border-red-600 focus-visible:bg-red-600",
        className
      )}
    >
      <AnimatePresence mode="wait" initial={false}>
        {inCart ? (
          <motion.span key="in-cart" className="flex" initial={{ scale: 0.3, rotate: -45 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0.3 }} transition={{ duration: 0.2 }}>
            <Check size={15} className={cn(isRemovable && "group-hover:hidden group-focus-visible:hidden")} />
            {isRemovable ? <Trash2 size={15} className="hidden group-hover:block group-focus-visible:block" /> : null}
          </motion.span>
        ) : (
          <motion.span key="add" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <ShoppingCart size={15} />
          </motion.span>
        )}
      </AnimatePresence>
      {inCart ? (
        <span aria-hidden className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-[#1a7f4b] shadow ring-1 ring-[#1a7f4b] group-hover:text-red-600 group-hover:ring-red-600">
          {inCartQty}
        </span>
      ) : null}
    </motion.button>
  );
}
