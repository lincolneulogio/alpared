"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ShoppingCart } from "lucide-react";

import { BrandLogo } from "@/components/brand/BrandLogo";
import { PageHero, useCart } from "@/components/cart";
import { Navbar, SiteFooter, TopBar } from "@/components/home";

export const CHECKOUT_CRUMBS = [{ label: "Inicio", href: "/" }, { label: "Carrito", href: "/carrito" }, { label: "Checkout" }];

export function CheckoutShell({ children, overlay }: { children: ReactNode; overlay?: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf8f1] font-sans dark:bg-background">
      <TopBar />
      <Navbar />
      {children}
      <SiteFooter />
      {overlay}
    </div>
  );
}

export function EmptyCheckout() {
  return (
    <CheckoutShell>
      <main className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-16 text-center">
        <ShoppingCart size={40} className="text-primary" />
        <h1 className="font-heading text-[24px] font-bold">No hay artículos para finalizar</h1>
        <p className="text-[13.5px] text-[#66736a]">Agrega artículos al carrito antes de ir al checkout.</p>
        <Link href="/catalogo" className="mt-2 rounded-lg bg-primary px-5 py-2.5 text-[13.5px] font-bold text-white">Ver catálogo</Link>
      </main>
    </CheckoutShell>
  );
}

/** Mientras se verifican precios y disponibilidad, o si el carrito tiene artículos no disponibles. */
export function VerifyingCart() {
  const { productsLoading, productsLoaded, productsError, refreshProducts } = useCart();
  return (
    <CheckoutShell>
      <main className="flex-1">
        <PageHero slot="Checkout" crumbs={CHECKOUT_CRUMBS} title="Verificando tu carrito" subtitle="Confirmamos los precios y la disponibilidad actuales antes de continuar." />
        <section className="mx-auto my-10 w-full max-w-xl rounded-xl bg-white p-6 text-center shadow-[0_1px_8px_rgba(0,0,0,0.08)]" aria-live="polite">
          {productsLoading || !productsLoaded ? (
            <p role="status" className="text-[14px] text-[#66736a]">Actualizando artículos y precios…</p>
          ) : productsError ? (
            <>
              <p role="alert" className="text-[14px] text-red-700">{productsError}</p>
              <button type="button" onClick={() => void refreshProducts()} className="mt-4 rounded-lg bg-primary px-5 py-2.5 text-[13.5px] font-bold text-white hover:bg-primary-hover">
                Reintentar
              </button>
            </>
          ) : (
            <p role="alert" className="text-[14px] text-amber-900">
              Un artículo del carrito ya no está disponible en el catálogo. Ajusta el carrito para continuar.
            </p>
          )}
          <Link href="/carrito" className="mt-4 inline-flex items-center gap-2 text-[13px] font-bold text-primary hover:underline">
            Revisar carrito
            <ArrowRight size={14} />
          </Link>
        </section>
      </main>
    </CheckoutShell>
  );
}

export function ProcessingOverlay() {
  const title = "Preparando tu solicitud";
  return (
    <div role="status" aria-live="assertive" aria-label={title} className="fixed inset-0 z-[90] flex items-center justify-center bg-[#07110b]/75 p-4 backdrop-blur-[3px]">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-white p-7 text-center shadow-2xl dark:border-[#304036] dark:bg-card">
        <span className="mx-auto flex h-20 w-24 items-center justify-center rounded-2xl bg-[#eef3ec] dark:bg-[#1b3427]">
          <BrandLogo size={52} priority />
        </span>
        <span className="mx-auto mt-5 block h-8 w-8 animate-spin rounded-full border-[3px] border-[#d7e6dc] border-t-primary dark:border-[#304036] dark:border-t-[#78c895]" aria-hidden />
        <h2 className="mt-4 font-heading text-[18px] font-bold text-[#17251c] dark:text-[#e8efe9]">{title}</h2>
        <p className="mt-1.5 text-[13px] text-[#66736a] dark:text-[#a4b0a7]">Validamos precios y datos de entrega.</p>
        <p className="mt-4 text-[11.5px] font-semibold text-primary dark:text-[#78c895]">Compra segura con AlpaRed</p>
      </div>
    </div>
  );
}
