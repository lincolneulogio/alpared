"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { useSession } from "@/components/cuenta/SessionContext";
import { isAdminRole } from "@/lib/admin-permissions";
import type { Product, ProductBadge } from "../data";

const BADGE_STYLES: Record<ProductBadge, string> = {
  disponible: "bg-[#1a7f4b] text-white",
  "bajo-pedido": "bg-accent text-white",
  agotado: "bg-zinc-500 text-white",
};

/** Etiqueta de estado reutilizable (Disponible / Bajo pedido). */
export function ProductBadgeLabel({ badge, label }: { badge: ProductBadge; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm",
        BADGE_STYLES[badge]
      )}
    >
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

interface ProductCardProps {
  product: Product;
  className?: string;
}

/** Tarjeta de artículo del catálogo reutilizable (imagen + badge + nombre + precio + carrito). */
export function ProductCard({ product, className }: ProductCardProps) {
  const { isPending, role } = useSession();
  const canShop = !isPending && !isAdminRole(role);
  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-xl bg-white shadow-[0_1px_8px_rgba(0,0,0,0.08)] transition-shadow hover:shadow-[0_8px_24px_rgba(0,0,0,0.12)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]",
        className
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <Image
          src={product.imageSrc}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 300px"
          unoptimized={product.imageSrc.startsWith("https://")}
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {product.badge && product.badgeLabel ? (
          <div className="absolute top-2.5 left-2.5">
            <ProductBadgeLabel badge={product.badge} label={product.badgeLabel} />
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3 min-[420px]:flex-row min-[420px]:items-end min-[420px]:justify-between sm:p-3.5">
        <div className="min-w-0">
          <h3 className="truncate text-[13.5px] font-semibold text-[#17251c] dark:text-[#e8efe9]" title={product.name}>
            <Link href={product.href} className="hover:text-primary dark:hover:text-[#78c895]">
              {product.name}
            </Link>
          </h3>
          <p className="mt-0.5 text-[13px] font-bold text-[#17251c] dark:text-[#e8efe9]">
            {product.price}
            {product.unit ? <span className="font-medium text-[#66736a] dark:text-[#a4b0a7]">{product.unit}</span> : null}
          </p>
        </div>
        {canShop ? <AddToCartButton productId={product.id} qty={product.minOrderQuantity ?? 1} productName={product.name} variant="icon-round" label={`Agregar ${product.name} al carrito`} /> : null}
      </div>
    </article>
  );
}

interface ArrowCircleButtonProps {
  label: string;
  href: string;
  className?: string;
}

/** Botón circular con flecha, usado en cards de categorías. */
export function ArrowCircleButton({ label, href, className }: ArrowCircleButtonProps) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-full border border-accent/60 text-[#b97f0a] transition-colors hover:bg-accent hover:text-white dark:text-[#d5ad62]",
        className
      )}
    >
      <ArrowRight size={15} />
    </Link>
  );
}
