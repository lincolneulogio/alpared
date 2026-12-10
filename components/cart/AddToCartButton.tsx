"use client";

import { useState } from "react";
import { Check, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/lib/store/cart-store";
import { cartLineKey } from "@/lib/checkout/stock-policy";
import { CartIconButton } from "./CartIconButton";

interface AddToCartButtonProps {
  productId: string;
  variantId?: string;
  qty?: number;
  variant?: "icon" | "icon-round" | "full" | "warning";
  label?: string;
  /** Nombre del artículo para los textos de quitar del carrito. */
  productName?: string;
  disabled?: boolean;
  className?: string;
}

/** Botón de agregar al carrito; las variantes de icono reflejan si el artículo ya está en el carrito y permiten quitarlo. */
export function AddToCartButton({ productId, variantId, qty = 1, variant = "icon", label, productName, disabled = false, className }: AddToCartButtonProps) {
  const lineKey = cartLineKey(productId, variantId);
  if (variant === "full" || variant === "warning") {
    return <FullAddToCartButton lineKey={lineKey} qty={qty} warning={variant === "warning"} label={label} disabled={disabled} className={className} />;
  }
  return (
    <CartIconButton
      lineKey={lineKey}
      qty={qty}
      round={variant === "icon-round"}
      productName={productName}
      label={label}
      disabled={disabled}
      className={className}
    />
  );
}

interface FullAddToCartButtonProps {
  lineKey: string;
  qty: number;
  warning: boolean;
  label?: string;
  disabled: boolean;
  className?: string;
}

/** Botón ancho de la ficha de producto: si ya hay unidades en el carrito, ofrece agregar más. */
function FullAddToCartButton({ lineKey, qty, warning, label, disabled, className }: FullAddToCartButtonProps) {
  const hasHydrated = useCartStore((state) => state.hasHydrated);
  const inCartQty = useCartStore((state) => state.rawLines.find((line) => line.id === lineKey)?.qty ?? 0);
  const add = useCartStore((state) => state.add);
  const [added, setAdded] = useState(false);
  const isDisabled = disabled || !hasHydrated;
  const idleLabel = label ?? (inCartQty > 0 ? `Agregar más · ${inCartQty} en el carrito` : "Agregar al carrito");

  const handle = () => {
    if (isDisabled) return;
    add(lineKey, qty);
    setAdded(true);
    toast.success("Agregado al carrito", { description: qty > 1 ? `Cantidad: ${qty}` : undefined });
    window.setTimeout(() => setAdded(false), 1600);
  };

  return (
    <motion.button
      type="button"
      whileTap={isDisabled ? undefined : { scale: 0.97 }}
      whileHover={isDisabled ? undefined : { scale: 1.01 }}
      onClick={handle}
      disabled={isDisabled}
      className={cn(
        "flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-3 text-[13.5px] font-bold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        isDisabled ? "bg-gray-400" : added ? "bg-[#1a7f4b]" : warning ? "bg-accent hover:bg-accent/90" : "bg-primary hover:bg-primary-hover",
        className
      )}
    >
      <AnimatePresence mode="wait">
        {added ? (
          <motion.span key="check" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} className="flex items-center gap-2">
            <Check size={16} />
            ¡Agregado al carrito!
          </motion.span>
        ) : (
          <motion.span key="cart" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-2">
            <ShoppingCart size={16} />
            {idleLabel}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
