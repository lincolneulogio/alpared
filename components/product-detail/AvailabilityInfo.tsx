"use client";

import { AlertCircle, CheckCircle2, Clock } from "lucide-react";
import type { CatalogProduct } from "@/components/catalog/data";
import { itemNoun, outOfStockLabel } from "@/lib/catalog/terminology";

interface AvailabilityInfoProps {
  product: CatalogProduct;
  staffView?: boolean;
}

/** Muestra información clara y contextual sobre el estado de disponibilidad del ejemplar o producto. */
export function AvailabilityInfo({ product, staffView = false }: AvailabilityInfoProps) {
  const madeToOrder = product.availability === "bajo-pedido";
  const stock = product.stock ?? 0;
  const isOutOfStock = !madeToOrder && stock <= 0;
  const noun = itemNoun(product.type);

  if (isOutOfStock) {
    return (
      <div className="rounded-xl border border-red-100 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950">
        <div className="flex items-start gap-3">
          <AlertCircle size={18} className="shrink-0 text-red-600 dark:text-red-400 mt-0.5" aria-hidden />
          <div>
            <p className="text-[13px] font-bold text-red-900 dark:text-red-200">{outOfStockLabel(product.type)}</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-red-800 dark:text-red-300">
              Este {noun} no está disponible en este momento. Puedes contactarnos por WhatsApp para conocer cuándo volverá a estar en stock o para solicitar una cotización personalizada.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (madeToOrder) {
    return (
      <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-4 dark:border-yellow-900 dark:bg-yellow-950">
        <div className="flex items-start gap-3">
          <Clock size={18} className="shrink-0 text-yellow-600 dark:text-yellow-400 mt-0.5" aria-hidden />
          <div>
            <p className="text-[13px] font-bold text-yellow-900 dark:text-yellow-200">Disponible bajo pedido</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-yellow-800 dark:text-yellow-300">
              {staffView
                ? `Este ${noun} se ofrece bajo pedido. Confirmaremos la disponibilidad exacta y el plazo de entrega (2–4 semanas) antes de solicitar el adelanto.`
                : `Puedes agregar este ${noun} al carrito. Confirmaremos su disponibilidad exacta y el plazo de entrega (2–4 semanas) antes de procesar tu pago.`}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-green-200 bg-green-50 p-4 dark:border-green-900 dark:bg-green-950">
      <div className="flex items-start gap-3">
        <CheckCircle2 size={18} className="shrink-0 text-green-600 dark:text-green-400 mt-0.5" aria-hidden />
        <div>
          <p className="text-[13px] font-bold text-green-900 dark:text-green-200">Disponible en stock</p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-green-800 dark:text-green-300">
            Tenemos este {noun} disponible. Tu pedido será procesado inmediatamente después del pago.
          </p>
        </div>
      </div>
    </div>
  );
}
