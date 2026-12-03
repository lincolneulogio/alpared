"use client";

import { useState } from "react";
import { Check, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/lib/utils";
import { useCart } from "./CartContext";
import { cartLineKey } from "@/lib/checkout/stock-policy";

interface AddToCartButtonProps {
  productId: string;
  variantId?: string;
  qty?: number;
  variant?: "icon" | "icon-round" | "full" | "warning";
  label?: string;
  disabled?: boolean;
  className?: string;
}

/** Botón de agregar al carrito reutilizable, conectado al carrito persistente. */
export function AddToCartButton({ productId, variantId, qty = 1, variant = "icon", label, disabled = false, className }: AddToCartButtonProps) {
  const { add, hasHydrated } = useCart();
  const [added, setAdded] = useState(false);
  const isDisabled = disabled || !hasHydrated;

  const handle = () => {
    if (!hasHydrated) return;
    add(cartLineKey(productId, variantId), qty);
    setAdded(true);
    toast.success("Agregado al carrito", { description: qty > 1 ? `Cantidad: ${qty}` : undefined });
    window.setTimeout(() => setAdded(false), 1600);
  };

  if (variant === "full" || variant === "warning") {
    return (
      <motion.button
        type="button"
        whileTap={isDisabled ? undefined : { scale: 0.97 }}
        whileHover={isDisabled ? undefined : { scale: 1.01 }}
        onClick={handle}
        disabled={isDisabled}
        className={cn(
          "flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-3 text-[13.5px] font-bold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60",
          variant === "warning"
            ? isDisabled ? "bg-gray-400" : added ? "bg-[#1a7f4b]" : "bg-accent hover:bg-accent/90"
            : isDisabled ? "bg-gray-400" : added ? "bg-[#1a7f4b]" : "bg-primary hover:bg-primary-hover",
          className
        )}
      >
        <AnimatePresence mode="wait">
          {added ? (
            <motion.span
              key="check"
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              className="flex items-center gap-2"
            >
              <Check size={16} />
              ¡Agregado al carrito!
            </motion.span>
          ) : (
            <motion.span
              key="cart"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2"
            >
              <ShoppingCart size={16} />
              {label ?? "Agregar al carrito"}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    );
  }

  return (
    <motion.button
      type="button"
      whileTap={isDisabled ? undefined : { scale: 0.92 }}
      whileHover={isDisabled ? undefined : { scale: 1.08 }}
      onClick={handle}
      disabled={isDisabled}
      aria-label={added ? "¡Agregado al carrito!" : (label ?? "Agregar al carrito")}
      title={disabled ? "No disponible" : !hasHydrated ? "Cargando carrito" : added ? "¡Agregado!" : (label ?? "Agregar al carrito")}
      className={cn(
        variant === "icon-round"
          ? "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-accent/60 text-[#b97f0a] transition-colors hover:bg-accent hover:text-white disabled:cursor-not-allowed disabled:opacity-50 dark:text-[#d5ad62]"
          : "flex h-8 w-8 items-center justify-center rounded-md border border-accent/60 text-[#b97f0a] transition-colors hover:bg-accent hover:text-white disabled:cursor-not-allowed disabled:opacity-50 dark:text-[#d5ad62]",
        added && "border-[#1a7f4b] bg-[#1a7f4b] text-white hover:bg-[#1a7f4b] hover:text-white",
        className
      )}
    >
      <AnimatePresence mode="wait">
        {added ? (
          <motion.span
            key="added"
            initial={{ scale: 0.3, rotate: -45 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0.3 }}
            transition={{ duration: 0.2 }}
          >
            <Check size={15} />
          </motion.span>
        ) : (
          <motion.span key="normal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <ShoppingCart size={15} />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
