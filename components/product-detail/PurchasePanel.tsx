"use client";

import { useState } from "react";
import { Minus, Plus, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { AvailabilityInfo } from "./AvailabilityInfo";
import { ContactActions } from "./ContactActions";
import { StockAlertForm } from "./StockAlertForm";
import type { CatalogProduct } from "@/components/catalog/data";
import { itemNoun, outOfStockLabel } from "@/lib/catalog/terminology";
import { getQuantityLabel } from "./data";
import { MAX_ORDER_QUANTITY, orderQuantityRange } from "@/lib/checkout/stock-policy";
import { useSiteSnapshot } from "@/lib/site/use-site";
import { useSession } from "@/components/cuenta/SessionContext";
import { isAdminRole } from "@/lib/admin-permissions";

interface PurchasePanelProps {
  product: CatalogProduct;
}

/** Panel de compra con precio, cantidad y acciones comerciales. */
export function PurchasePanel({ product }: PurchasePanelProps) {
  const reviewCount = product.reviewCount ?? 0;
  const rating = product.averageRating;
  const { settings } = useSiteSnapshot();
  const { isPending, role } = useSession();
  const staffView = isAdminRole(role);
  const canShop = !isPending && !staffView;
  const initialQuantity = Math.max(1, product.minOrderQuantity ?? 1);
  const [quantity, setQuantity] = useState(initialQuantity);
  const [quantityInput, setQuantityInput] = useState(String(initialQuantity));
  const [variantId, setVariantId] = useState(product.variants?.[0]?.id ?? "");
  const selectedVariant = product.variants?.find((item) => item.id === variantId);
  const madeToOrder = product.availability === "bajo-pedido";
  const stock = selectedVariant ? selectedVariant.stock : product.stock ?? 0;
  const range = orderQuantityRange(stock, product.availability, product.minOrderQuantity);
  const belowMinimum = !range.purchasable && stock > 0;
  const isOutOfStock = (!madeToOrder && stock <= 0) || belowMinimum;
  const priceLabel = selectedVariant?.price || product.price;
  const minQuantity = range.min;
  const maxQuantity = range.max;
  const limitedByStock = maxQuantity < MAX_ORDER_QUANTITY;
  const parsedInput = Number(quantityInput);
  const quantityError = isOutOfStock
    ? null
    : quantityInput.trim() === "" || !Number.isInteger(parsedInput)
      ? "Ingresa una cantidad entera."
      : parsedInput < minQuantity
        ? `La cantidad mínima es ${minQuantity}.`
        : parsedInput > maxQuantity
          ? `Solo hay ${maxQuantity} disponible${maxQuantity === 1 ? "" : "s"}.`
          : null;

  const applyQuantity = (next: number) => {
    const upper = Math.max(minQuantity, maxQuantity);
    const clamped = Math.max(minQuantity, Math.min(upper, Math.floor(next) || minQuantity));
    setQuantity(clamped);
    setQuantityInput(String(clamped));
  };

  // El botón está habilitado si:
  // 1. El artículo NO está agotado (outOfStock = false)
  // 2. Si hay variantes, una debe estar seleccionada
  const isAddToCartDisabled = isOutOfStock || Boolean(quantityError) || (Boolean(product.variants?.length) && !selectedVariant);

  const whatsappHref = `https://wa.me/${settings.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(`Hola, me interesa ${product.name} (${product.price}). ¿Sigue disponible?`)}`;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11.5px] font-bold text-[#17251c] dark:text-[#e8efe9]">{product.categoryLabel}</span>
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
            isOutOfStock ? "bg-gray-500 text-white" : product.availability === "disponible" ? "bg-[#1a7f4b] text-white" : "bg-accent text-white"
          )}
        >
          {isOutOfStock ? "Agotado" : product.availabilityLabel}
        </span>
      </div>

      <h1 className="mt-1.5 font-heading text-[24px] leading-tight font-bold text-balance text-[#17251c] sm:text-[30px] lg:text-[34px] dark:text-[#e8efe9]">
        {product.name}
      </h1>
      <p className="mt-1 text-[13px] text-[#66736a] dark:text-[#a4b0a7]">{product.description}</p>

      <p className="mt-2.5 flex items-center gap-1.5 text-[12.5px] text-[#66736a] dark:text-[#a4b0a7]" aria-label={reviewCount && rating !== null && rating !== undefined ? `Calificación ${rating.toFixed(1)} de 5, ${reviewCount} reseñas` : `Este ${itemNoun(product.type)} aún no tiene valoraciones`}>
        {reviewCount > 0 && rating !== null && rating !== undefined ? (
          <>
            <span className="flex text-accent" aria-hidden>
              {Array.from({ length: 5 }, (_, index) => <Star key={index} size={14} fill={index < Math.round(rating) ? "currentColor" : "none"} />)}
            </span>
            <strong className="text-[#17251c]">{rating.toFixed(1)}</strong> ({reviewCount} reseñas)
          </>
        ) : <span>Aún no hay valoraciones</span>}
      </p>

      <p className="mt-3 text-[26px] font-bold text-[#164b2d] dark:text-[#78c895]">
        {priceLabel}
        {product.unit ? <span className="text-[15px] font-medium text-[#66736a]"> {product.unit}</span> : null}
      </p>

      {/* Información de disponibilidad */}
      <div className="mt-4">
        <AvailabilityInfo product={product} staffView={isPending || staffView} />
      </div>

      {isPending ? (
        <p role="status" className="mt-4 text-[12.5px] text-[#66736a] dark:text-[#a4b0a7]">Verificando las acciones disponibles…</p>
      ) : staffView ? (
        <div role="note" className="mt-4 rounded-lg border border-[#d9e3d6] bg-[#f4f6f0] p-3 text-[12.5px] text-[#475467] dark:border-[#304036] dark:bg-[#1b3427] dark:text-[#a4b0a7]">
          Estás en modo de consulta para personal. La compra y las opciones de atención al comprador están disponibles para clientes y visitantes.
        </div>
      ) : (
      <div className="mt-4">
        {product.variants && product.variants.length > 0 ? (
          <label className="mb-3 block text-[12.5px] font-bold text-[#17251c]">
            Presentación
            <select value={variantId} onChange={(event) => { setVariantId(event.target.value); applyQuantity(minQuantity); }} className="mt-1.5 w-full rounded-lg border border-[#e5e8e3] bg-[#fafafa] px-3 py-2.5 text-[13px] font-normal">
              {product.variants.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.price || product.price} · {madeToOrder ? "Bajo pedido" : `Stock ${item.stock}`}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <p className="mb-2 text-[12.5px] font-bold text-[#17251c]">{getQuantityLabel(product)}</p>
        <div className="flex flex-col gap-2.5 min-[400px]:flex-row min-[400px]:items-center">
          <div className="flex items-center gap-1 rounded-lg">
            <button
              type="button"
              onClick={() => applyQuantity(quantity - 1)}
              disabled={quantity <= minQuantity || isOutOfStock}
              aria-label="Reducir cantidad"
              className="flex h-10 w-9 items-center justify-center rounded-lg bg-[#f4f6f0] text-[#17251c] transition-colors hover:bg-[#e8f0ea] disabled:opacity-40"
            >
              <Minus size={15} />
            </button>
            <input type="number" min={minQuantity} max={maxQuantity} step={1} aria-label="Cantidad"
              value={quantityInput}
              disabled={isOutOfStock}
              aria-invalid={Boolean(quantityError)}
              aria-describedby="quantity-range"
              onChange={(event) => {
                const raw = event.target.value;
                setQuantityInput(raw);
                const value = Number(raw);
                if (raw.trim() !== "" && Number.isInteger(value) && value >= minQuantity && value <= maxQuantity) setQuantity(value);
              }}
              onBlur={() => applyQuantity(Number(quantityInput))}
              className={cn(
                "w-20 rounded border px-1 text-center text-[14px] font-bold",
                quantityError && "border-red-500 text-red-600"
              )} />
            <button
              type="button"
              onClick={() => applyQuantity(quantity + 1)}
              disabled={isOutOfStock || quantity >= maxQuantity}
              aria-label="Aumentar cantidad"
              className="flex h-10 w-9 items-center justify-center rounded-lg bg-[#f4f6f0] text-[#17251c] transition-colors hover:bg-[#e8f0ea] dark:bg-[#1b3427] dark:text-[#e8efe9] dark:hover:bg-[#243229] disabled:opacity-40"
            >
              <Plus size={15} />
            </button>
          </div>
          <AddToCartButton 
            productId={product.id} 
            variantId={selectedVariant?.id} 
            qty={quantity} 
            variant={madeToOrder ? "warning" : "full"} 
            disabled={isAddToCartDisabled} 
            label={isOutOfStock ? outOfStockLabel(product.type) : undefined} 
          />
        </div>
        <p id="quantity-range" aria-live="polite" className={cn("mt-1.5 text-[12px]", quantityError ? "font-semibold text-red-600" : "text-[#66736a] dark:text-[#a4b0a7]")}>
          {belowMinimum
            ? `El pedido mínimo es ${minQuantity} y solo hay ${stock} disponible${stock === 1 ? "" : "s"}. Escríbenos para coordinar.`
            : isOutOfStock
            ? "Sin unidades disponibles por ahora."
            : quantityError
              ? `${quantityError} Elige entre ${minQuantity} y ${maxQuantity}.`
              : limitedByStock
                ? `Mínimo ${minQuantity} · Máximo ${maxQuantity} disponible${maxQuantity === 1 ? "" : "s"}`
                : `Mínimo ${minQuantity} · ${itemNoun(product.type, { capitalize: true })} bajo pedido`}
        </p>
      </div>
      )}

      {canShop && product.slug && !madeToOrder && !product.variants?.length && stock <= 0 ? (
        <StockAlertForm slug={product.slug} productName={product.name} />
      ) : null}

      {canShop ? <ContactActions whatsappHref={whatsappHref} productName={product.name} /> : null}

      <p className="mt-3 text-[12px] text-[#66736a] dark:text-[#a4b0a7]">
        Venta por {product.unit ? product.unit.replace(/^\//, "") : "unidad"}.
      </p>
    </div>
  );
}
