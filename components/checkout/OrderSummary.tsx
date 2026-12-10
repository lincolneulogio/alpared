"use client";

import Image from "next/image";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";

import { formatPEN, useCart } from "@/components/cart";
import { IGV_EXEMPT_LABEL } from "@/lib/checkout/tax";
import { totalAnimals, wholesaleDiscountCents } from "@/lib/checkout/wholesale";
import { splitInTwo } from "@/lib/orders/payment-plan";
import { useSiteSnapshot } from "@/lib/site/use-site";

/** Estimación en el cliente; el servidor recalcula el total al registrar la solicitud. */
function useOrderEstimate() {
  const { settings } = useSiteSnapshot();
  const { lines, subtotal } = useCart();
  const animals = totalAnimals(lines.map(({ qty }) => ({ qty })));
  const subtotalCents = Math.round(subtotal * 100);
  const wholesaleCents = wholesaleDiscountCents(animals, subtotalCents, settings.wholesale);
  const totalCents = subtotalCents - wholesaleCents;
  const { wholesale } = settings;
  const animalsToWholesale = wholesale.minAnimals > 0 && wholesale.discountPerAnimalCents > 0 ? Math.max(0, wholesale.minAnimals - animals) : 0;
  return { lines, subtotal, animals, wholesaleCents, totalCents, split: splitInTwo(Math.max(0, totalCents)), animalsToWholesale, wholesale };
}

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between">
      <dt className="text-[#66736a] dark:text-[#a4b0a7]">{label}</dt>
      <dd className={strong ? "font-bold text-[#17251c] dark:text-[#e8efe9]" : "font-semibold text-[#17251c] dark:text-[#e8efe9]"}>{value}</dd>
    </div>
  );
}

export function OrderSummary() {
  const estimate = useOrderEstimate();
  const { lines, animals, wholesale } = estimate;
  return (
    <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card" aria-label="Resumen de tu pedido">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-[14px] font-bold text-[#17251c] dark:text-[#e8efe9]">
          <ShoppingCart size={16} className="text-primary" /> Resumen del pedido ({lines.length})
        </h2>
        <Link href="/carrito" className="text-[12px] font-semibold text-primary hover:underline">Editar carrito</Link>
      </div>
      <ul className="mt-4 space-y-3">
        {lines.map(({ product, qty, lineTotal }) => (
          <li key={product.id} className="flex items-center gap-3">
            <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg">
              <Image src={product.imageSrc} alt="" fill sizes="48px" className="object-cover" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12.5px] font-bold text-[#17251c] dark:text-[#e8efe9]">{product.name}</span>
              <span className="block text-[11.5px] text-[#66736a] dark:text-[#a4b0a7]">
                {product.price}
                {product.unit ? ` ${product.unit}` : ""} · Cantidad: {qty}
              </span>
            </span>
            <span className="text-[12.5px] font-bold text-[#17251c] dark:text-[#e8efe9]">{formatPEN(lineTotal)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-4 space-y-1.5 border-t border-[#eef0ec] pt-3 text-[12.5px] dark:border-[#27382d]">
        <Row label="Subtotal" value={formatPEN(estimate.subtotal)} />
        <Row label="Envío" value="Incluido" />
        {estimate.wholesaleCents > 0 ? (
          <div className="flex justify-between">
            <dt className="text-[#66736a] dark:text-[#a4b0a7]">Descuento mayorista ({animals} animales)</dt>
            <dd className="font-semibold text-primary">−{formatPEN(estimate.wholesaleCents / 100)}</dd>
          </div>
        ) : null}
        <Row label="IGV" value="Exonerado" />
        <div className="flex justify-between rounded-lg bg-[#faf8f1] px-3 py-2 text-[13.5px] font-bold dark:bg-muted">
          <dt className="text-[#17251c] dark:text-[#e8efe9]">Total del pedido</dt>
          <dd className="text-primary">{formatPEN(estimate.totalCents / 100)}</dd>
        </div>
        <div className="pt-1">
          <Row label="Adelanto (50 %) tras confirmar" value={formatPEN(estimate.split.firstCents / 100)} strong />
        </div>
        <Row label="Saldo contra entrega" value={formatPEN(estimate.split.secondCents / 100)} />
      </dl>
      <p className="mt-2 text-[11px] text-[#66736a] dark:text-[#a4b0a7]">{IGV_EXEMPT_LABEL}: venta de animales vivos. El total final se confirma al registrar la solicitud.</p>
      {estimate.animalsToWholesale > 0 && animals > 0 ? (
        <p className="mt-2 rounded-lg bg-primary/5 px-3 py-2 text-[11.5px] text-[#344054] dark:text-[#a4b0a7]">
          Desde {wholesale.minAnimals} animales por pedido descontamos {formatPEN(wholesale.discountPerAnimalCents / 100)} por animal. Te faltan {estimate.animalsToWholesale}.
        </p>
      ) : null}
    </section>
  );
}
