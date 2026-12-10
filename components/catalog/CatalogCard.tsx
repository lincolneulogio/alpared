"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { useFavorites } from "@/components/cuenta/FavoritesContext";
import { useSession } from "@/components/cuenta/SessionContext";
import { useCartStore } from "@/lib/store/cart-store";
import { parseCartLineKey } from "@/lib/checkout/stock-policy";
import { isAdminRole } from "@/lib/admin-permissions";
import type { CatalogProduct, ViewMode } from "./data";

interface CatalogCardProps {
  product: CatalogProduct;
  layout?: ViewMode;
  className?: string;
}

/** Tarjeta de catálogo reutilizable: categoría + disponibilidad + favorito + precio + carrito. */
export function CatalogCard({ product, layout = "grid", className }: CatalogCardProps) {
  const { isPending, role } = useSession();
  const canShop = !isPending && !isAdminRole(role);
  const { isFavorite, toggle } = useFavorites();
  const favorite = isFavorite(product.id);
  const outOfStock = product.availability !== "bajo-pedido" && product.stock === 0;
  const hasHydrated = useCartStore((state) => state.hasHydrated);
  const simpleInCart = useCartStore((state) => state.rawLines
    .filter((line) => {
      const parsed = parseCartLineKey(line.id);
      return parsed.productId === product.id && parsed.variantId === null;
    })
    .reduce((total, line) => total + line.qty, 0));
  const variantsInCart = useCartStore((state) => state.rawLines
    .filter((line) => parseCartLineKey(line.id).productId === product.id && parseCartLineKey(line.id).variantId !== null)
    .reduce((total, line) => total + line.qty, 0));
  const showViewCart = canShop && hasHydrated && (simpleInCart > 0 || variantsInCart > 0);

  return (
    <article
      className={cn(
        "group flex overflow-hidden rounded-xl bg-white shadow-[0_1px_8px_rgba(0,0,0,0.08)] transition-shadow hover:shadow-[0_8px_24px_rgba(0,0,0,0.12)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]",
        layout === "grid" ? "flex-col" : "flex-row",
        className
      )}
    >
      <div className={cn("relative overflow-hidden", layout === "grid" ? "aspect-[16/10]" : "w-28 min-[400px]:w-40 sm:w-56")}>
        <Image
          src={product.imageSrc}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 300px"
          unoptimized={product.imageSrc.startsWith("https://")}
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <span className="absolute top-2 left-2 rounded-md bg-primary px-1.5 py-1 text-[10px] font-bold text-white shadow-sm min-[420px]:px-2 min-[420px]:text-[11px] sm:top-2.5 sm:left-2.5">
          {product.categoryLabel}
        </span>
        <span
          className={cn(
            "absolute bottom-2 left-2 max-w-[calc(100%-1rem)] truncate rounded-full px-1.5 py-1 text-[10px] font-semibold whitespace-nowrap shadow-sm min-[420px]:px-2.5 min-[420px]:text-[11px] sm:bottom-2.5 sm:left-2.5",
            outOfStock ? "bg-gray-500 text-white" : product.availability === "disponible" ? "bg-[#1a7f4b] text-white" : "bg-accent text-white"
          )}
        >
          {outOfStock ? "Agotado" : product.availabilityLabel}
        </span>
        {canShop ? (
          <button
            type="button"
            onClick={() => toggle(product.id)}
            aria-label={favorite ? `Quitar ${product.name} de favoritos` : `Agregar ${product.name} a favoritos`}
            aria-pressed={favorite}
            className={cn(
              "absolute top-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-sm transition-colors sm:top-2.5 sm:right-2.5 sm:h-7 sm:w-7",
              favorite ? "text-red-500" : "text-[#344054] hover:text-red-500"
            )}
          >
            <Heart size={14} fill={favorite ? "currentColor" : "none"} />
          </button>
        ) : null}
      </div>

      <div className="flex flex-1 min-w-0 flex-col p-2.5 sm:p-4">
        <h3 className="min-w-0 truncate text-[14px] font-bold text-[#17251c]">
          <Link href={product.href} className="transition-colors hover:text-primary" title={product.name}>
            {product.name}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-[12px] leading-snug break-words text-[#66736a]">{product.description}</p>
        <div className="mt-auto flex min-w-0 items-end justify-between gap-2 pt-3">
          <p className="min-w-0 text-[13px] font-bold break-words text-[#17251c] sm:text-[14px]">
            {product.price}
            {product.unit ? <span className="font-medium text-[#66736a]"> {product.unit}</span> : null}
          </p>
          <div className="flex shrink-0 items-center gap-1.5">
            {product.variants?.length ? (
              <Link
                href={product.href}
                className={cn("rounded-lg px-3 py-2 text-[12px] font-bold text-white", canShop && variantsInCart > 0 ? "bg-[#1a7f4b]" : "bg-primary")}
                aria-label={canShop && variantsInCart > 0 ? `Elegir presentación de ${product.name} (${variantsInCart} en el carrito)` : `Ver presentaciones de ${product.name}`}
              >
                {canShop && variantsInCart > 0 ? `En carrito · ${variantsInCart}` : "Ver opciones"}
              </Link>
            ) : canShop ? (
              <AddToCartButton
                productId={product.id}
                qty={product.minOrderQuantity ?? 1}
                productName={product.name}
                disabled={outOfStock}
                label={outOfStock ? `${product.name} agotado` : `Agregar ${product.name} al carrito`}
              />
            ) : null}
            {showViewCart ? (
              <Link
                href="/carrito"
                className="whitespace-nowrap rounded-lg border border-[#1a7f4b] px-2 py-2 text-[11px] font-bold text-[#1a7f4b] transition-colors hover:bg-[#1a7f4b] hover:text-white dark:text-[#78c895]"
              >
                Ver carrito
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}
