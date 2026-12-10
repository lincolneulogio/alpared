"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Lock, Minus, Plus, ShieldCheck, ShoppingCart, Trash2 } from "lucide-react";
import { TopBar, Navbar, SiteFooter } from "@/components/home";
import { NewsletterCTA } from "@/components/catalog/NewsletterCTA";
import { orderQuantityRange } from "@/lib/checkout/stock-policy";
import { PageHero, RelatedCarousel, TrustStrip, formatPEN, useCart } from "@/components/cart";
import { StaffStoreNotice } from "@/components/cart/StaffStoreNotice";
import { useSession } from "@/components/cuenta/SessionContext";
import { isAdminRole } from "@/lib/admin-permissions";

function EmptyCart() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-3 px-4 py-16 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#eef3ec] dark:bg-[#1b3427]">
        <ShoppingCart size={26} className="text-primary dark:text-[#78c895]" />
      </span>
      <h2 className="font-heading text-[22px] font-bold text-[#17251c] dark:text-[#e8efe9]">Tu carrito está vacío</h2>
      <p className="text-[13.5px] text-[#66736a] dark:text-[#a4b0a7]">
        Explora el catálogo y agrega ovinos y camélidos de los Andes.
      </p>
      <Link
        href="/catalogo"
        className="mt-2 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-[13.5px] font-bold text-white hover:bg-primary-hover"
      >
        Ver catálogo
        <ArrowRight size={15} />
      </Link>
    </div>
  );
}

function CartPageContent() {
  const {
    lines,
    rawLines,
    unavailableLines,
    count,
    subtotal,
    productsLoading,
    productsLoaded,
    productsError,
    hasHydrated,
    refreshProducts,
    setQty,
    remove,
    clear,
  } = useCart();
  const productIdsKey = JSON.stringify(rawLines.map((line) => line.id).sort());

  useEffect(() => {
    void refreshProducts();
  }, [hasHydrated, productIdsKey, refreshProducts]);

  if (rawLines.length === 0) return <EmptyCart />;

  if (productsLoading || (!productsLoaded && !productsError)) {
    return (
      <p role="status" className="mx-auto w-full max-w-7xl px-4 py-16 text-center text-[14px] text-[#66736a] sm:px-6 dark:text-[#a4b0a7]">
        Actualizando artículos y precios del carrito…
      </p>
    );
  }

  if (productsError) {
    return (
      <div className="mx-auto w-full max-w-xl px-4 py-16 text-center sm:px-6">
        <p role="alert" className="text-[14px] text-red-700">{productsError}</p>
        <button
          type="button"
          onClick={() => void refreshProducts()}
          className="mt-4 rounded-lg bg-primary px-5 py-2.5 text-[13.5px] font-bold text-white hover:bg-primary-hover"
        >
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_340px]">
      {unavailableLines.length > 0 ? (
        <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-[13px] text-amber-950 lg:col-span-2 dark:border-amber-300/40 dark:bg-amber-400/10 dark:text-amber-100">
          <p className="font-bold">El catálogo cambió.</p>
          <p className="mt-1">Retira los artículos que ya no se pueden comprar o ajusta su cantidad para continuar.</p>
          <ul className="mt-2 space-y-1">
            {unavailableLines.map((line) => (
              <li key={line.id} className="flex items-center justify-between gap-3">
                <span>{line.product?.name ?? `Artículo ${line.id}`} · Cantidad: {line.qty}</span>
                <button
                  type="button"
                  onClick={() => line.suggestedQty && line.suggestedQty > 0 ? setQty(line.id, line.suggestedQty) : remove(line.id)}
                  className="shrink-0 font-bold underline"
                >
                  {line.suggestedQty && line.suggestedQty > 0 ? `Ajustar a ${line.suggestedQty}` : "Quitar"}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Artículos */}
      <section aria-label="Artículos seleccionados" className="h-fit rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-[18px] font-bold text-[#17251c]">
            Artículos seleccionados ({count})
          </h2>
          <button
            type="button"
            onClick={clear}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#66736a] hover:text-red-600"
          >
            <Trash2 size={14} />
            Vaciar carrito
          </button>
        </div>

        <ul className="mt-4 divide-y divide-[#eef0ec] dark:divide-[#304036]">
          {lines.map(({ id, product, qty, lineTotal }) => {
            const range = orderQuantityRange(product.stock, product.availability, product.minOrderQuantity);
            return (
            <li key={id} className="flex min-w-0 flex-col gap-3 py-4 min-[480px]:flex-row min-[480px]:gap-4">
              <Link href={product.href} className="relative h-24 w-full shrink-0 overflow-hidden rounded-lg min-[480px]:h-24 min-[480px]:w-24 sm:h-28 sm:w-32">
                <Image src={product.imageSrc} alt={product.name} fill sizes="128px" className="object-cover" />
              </Link>
              <div className="grid min-w-0 flex-1 gap-1 sm:grid-cols-[1fr_auto_auto_auto] sm:items-center sm:gap-4">
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-bold text-[#17251c]">
                    <Link href={product.href} className="hover:text-primary">
                      {product.name}
                    </Link>
                  </p>
                  <p className="line-clamp-2 text-[12px] text-[#66736a]">{product.description}</p>
                  <span
                    className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      product.availability === "bajo-pedido" ? "bg-accent text-white" : product.stock === 0 ? "bg-gray-500 text-white" : "bg-[#1a7f4b] text-white"
                    }`}
                  >
                    {product.availability === "bajo-pedido" ? product.availabilityLabel : product.stock === 0 ? "Agotado" : product.stock !== undefined && product.stock < qty ? `Stock: ${product.stock}` : product.availabilityLabel}
                  </span>
                </div>
                <p className="text-[13px] font-bold text-[#17251c]">
                  {product.price}
                  <span className="block text-[11.5px] font-normal text-[#66736a]">
                    {product.unit ? `${product.unit}` : "por unidad"}
                  </span>
                </p>
                <div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setQty(id, qty - 1)}
                    disabled={range.min > 1 && qty <= range.min}
                    aria-label={`Reducir cantidad de ${product.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f4f6f0] hover:bg-[#e8f0ea] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Minus size={14} />
                  </button>
                  <CartQuantityInput
                    key={qty}
                    value={qty}
                    min={range.min}
                    max={range.max}
                    label={`Cantidad de ${product.name}`}
                    onCommit={(value) => setQty(id, value)}
                  />
                  <button
                    type="button"
                    onClick={() => setQty(id, qty + 1)}
                    disabled={qty >= range.max}
                    aria-label={`Aumentar cantidad de ${product.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f4f6f0] hover:bg-[#e8f0ea] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Plus size={14} />
                  </button>
                </div>
                {range.min > 1 ? <p className="mt-1 text-[11px] text-[#66736a]">Pedido mínimo: {range.min}</p> : null}
                </div>
                <p className="text-[13.5px] font-bold text-[#17251c] sm:min-w-20 sm:text-right">
                  {formatPEN(lineTotal)}
                </p>
                <button
                  type="button"
                  onClick={() => remove(id)}
                  aria-label={`Quitar ${product.name} del carrito`}
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 text-red-500 hover:bg-red-100 sm:h-8 sm:w-8"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </li>
          );
          })}
        </ul>

        <Link
          href="/catalogo"
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-primary/30 px-4 py-2.5 text-[12.5px] font-bold text-primary hover:bg-primary hover:text-white"
        >
          <ArrowLeft size={14} />
          Continuar comprando
        </Link>
      </section>

      {/* Resumen */}
      <aside aria-label="Resumen del pedido" className="h-fit rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] sm:p-6 lg:sticky lg:top-24">
        <h2 className="font-heading text-[16px] font-bold text-[#17251c]">Resumen del pedido</h2>
        <ul aria-label="Desglose de artículos" className="mt-3 divide-y divide-[#eef0ec] dark:divide-[#304036]">
          {lines.map(({ product, qty, lineTotal }) => (
            <li key={product.id} className="flex items-start justify-between gap-3 py-3 text-[12.5px]">
              <div className="min-w-0">
                <p className="font-semibold text-[#17251c]">{product.name}</p>
                <p className="mt-0.5 text-[11.5px] text-[#66736a]">
                  {formatPEN(product.priceValue)}{product.unit ? ` ${product.unit}` : " c/u"} × {qty}
                </p>
              </div>
              <p className="shrink-0 text-right font-bold text-[#17251c] dark:text-[#e8efe9]">{formatPEN(lineTotal)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-2 space-y-2 border-t border-[#eef0ec] pt-3 text-[13px] dark:border-[#304036]">
          <div className="flex justify-between">
            <dt className="text-[#66736a] dark:text-[#a4b0a7]">Subtotal ({count} unidades)</dt>
            <dd className="font-semibold">{formatPEN(subtotal)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[#66736a] dark:text-[#a4b0a7]">Envío</dt>
            <dd className="text-right text-[12px] text-[#66736a] dark:text-[#a4b0a7]">Incluido, sujeto a confirmación</dd>
          </div>
        </dl>
        <div className="mt-4 flex items-center justify-between rounded-lg bg-[#faf8f1] px-4 py-3 dark:bg-muted">
          <span className="text-[13.5px] font-bold">Total estimado</span>
          <span className="text-[16px] font-bold text-primary dark:text-[#78c895]">{formatPEN(subtotal)}</span>
        </div>
        {unavailableLines.length === 0 ? (
          <Link
            href="/checkout"
            className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-[13.5px] font-bold text-white hover:bg-primary-hover"
          >
            <Lock size={15} />
            Proceder al checkout
            <ArrowRight size={15} />
          </Link>
        ) : (
          <p className="mt-4 text-center text-[12.5px] font-semibold text-amber-900 dark:text-amber-200">
            Quita los artículos no disponibles para continuar.
          </p>
        )}
        <p className="mt-4 flex gap-2.5 rounded-lg bg-[#faf8f1] p-3 text-[12px] leading-snug text-[#475467] dark:bg-muted dark:text-[#a4b0a7]">
          <ShieldCheck size={18} className="shrink-0 text-primary dark:text-[#78c895]" />
          <span>
            <strong className="text-[#17251c] dark:text-[#e8efe9]">Compra segura y protegida</strong>
            <span className="block">Tus datos están protegidos y serán utilizados solo para procesar tu pedido.</span>
          </span>
        </p>
      </aside>
    </div>
  );
}

export default function CarritoPage() {
  const { isPending, role } = useSession();
  const staffView = isAdminRole(role);

  return (
    <div className="flex min-h-screen flex-col bg-[#faf8f1] font-sans dark:bg-background">
      <TopBar />
      <Navbar />
      <main className="flex-1">
        {isPending || staffView ? (
          <StaffStoreNotice checking={isPending} />
        ) : (
          <>
            <PageHero
              slot="Carrito"
              crumbs={[{ label: "Inicio", href: "/" }, { label: "Carrito" }]}
              title="Tu carrito de compras"
              subtitle="Revisa tus artículos seleccionados y continúa con tu pedido."
            />
            <CartPageContent />
            <TrustStrip />
            <RelatedCarousel />
            <NewsletterCTA />
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

/** Campo de cantidad que valida al salir o con Enter, para poder escribir números de varias cifras. */
function CartQuantityInput({ value, min, max, label, onCommit }: { value: number; min: number; max: number; label: string; onCommit: (value: number) => void }) {
  const [draft, setDraft] = useState(String(value));
  const commit = () => {
    const parsed = Math.floor(Number(draft));
    const next = Number.isFinite(parsed) && parsed >= 1 ? Math.max(min, Math.min(max, parsed)) : value;
    setDraft(String(next));
    if (next !== value) onCommit(next);
  };
  return (
    <input type="number" min={min} max={max} step={1} value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
      aria-label={label}
      className="w-20 rounded border px-1 text-center text-[13.5px] font-bold" />
  );
}
