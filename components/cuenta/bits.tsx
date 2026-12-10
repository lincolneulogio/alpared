"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronDown, Heart, MapPin, Truck } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import type { CatalogProduct } from "@/components/catalog/data";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { formatPEN } from "@/components/cart/CartContext";
import { useFavorites } from "./FavoritesContext";
import type { AccountOrder } from "@/lib/store/account-store";
import { ORDER_STATUS_META, type OrderStatus } from "./data";
import { cn } from "@/lib/utils";
import { countItems } from "@/lib/catalog/terminology";

/* ─── Badge de estado ────────────────────────────────────────── */
export function StatusBadge({ status }: { status: OrderStatus }) {
  const meta = ORDER_STATUS_META[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-bold whitespace-nowrap", meta.pill)}>
      <span aria-hidden className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );
}

/* ─── Tabla de pedidos con acordeón interactivo (dashboard + mis pedidos) ─── */
export function OrdersTable({ orders, base = "/mi-cuenta/pedidos" }: { orders: AccountOrder[]; base?: string }) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedId((curr) => (curr === id ? null : id));
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-[12.5px]">
        <thead>
          <tr className="text-[#66736a] dark:text-muted-foreground">
            <th scope="col" className="bg-[#faf8f1] px-3 py-2.5 font-semibold first:rounded-l-lg dark:bg-muted">Pedido</th>
            <th scope="col" className="bg-[#faf8f1] px-3 py-2.5 font-semibold dark:bg-muted">Fecha</th>
            <th scope="col" className="bg-[#faf8f1] px-3 py-2.5 font-semibold dark:bg-muted">Artículos</th>
            <th scope="col" className="bg-[#faf8f1] px-3 py-2.5 font-semibold dark:bg-muted">Total</th>
            <th scope="col" className="bg-[#faf8f1] px-3 py-2.5 font-semibold dark:bg-muted">Estado</th>
            <th scope="col" className="bg-[#faf8f1] px-3 py-2.5 text-right font-semibold last:rounded-r-lg dark:bg-muted">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#eef0ec] dark:divide-border">
          {orders.map((order) => {
            const isExpanded = expandedId === order.id;
            return (
              <React.Fragment key={order.id}>
                <tr className={cn("transition-colors dark:hover:bg-white/[0.025]", isExpanded && "bg-[#f8faf7] dark:bg-[#142017]")}>
                  <td className="px-3 py-3 font-bold whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleExpand(order.id)}
                      className="group flex items-center gap-1.5 font-bold hover:text-primary transition-colors text-left"
                    >
                      <motion.span
                        animate={{ rotate: isExpanded ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                        className="text-[#929b94] group-hover:text-primary"
                      >
                        <ChevronDown size={15} />
                      </motion.span>
                      {order.number}
                    </button>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-[#475467] dark:text-muted-foreground">{order.dateLabel}</td>
                  <td className="px-3 py-3">
                    <span className="flex items-center gap-2">
                      <span className="flex -space-x-2">
                        {order.lines.slice(0, 2).map((l) => {
                          const imageSrc = l.imageSrc;
                          return (
                            <span key={l.productId} className="relative block h-8 w-8 overflow-hidden rounded-md border-2 border-white dark:border-card">
                              <Image src={imageSrc} alt="" fill sizes="32px" className="object-cover" />
                            </span>
                          );
                        })}
                      </span>
                      <span className="whitespace-nowrap text-[#475467] dark:text-muted-foreground">
                        {countItems(order.lines.length)}
                      </span>
                    </span>
                  </td>
                  <td className="px-3 py-3 font-bold whitespace-nowrap">{formatPEN(order.total)}</td>
                  <td className="px-3 py-3">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-3 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => toggleExpand(order.id)}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-medium text-[#66736a] hover:bg-black/5 dark:text-[#a4b0a7] dark:hover:bg-white/5"
                      >
                        {isExpanded ? "Ocultar" : "Vista previa"}
                      </button>
                      <Link
                        href={`${base}/${order.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-primary/30 px-2.5 py-1 text-[11.5px] font-bold text-primary transition-colors hover:bg-primary hover:text-white dark:text-[#78c895] dark:hover:text-white"
                      >
                        Detalles
                        <ArrowRight size={12} />
                      </Link>
                    </div>
                  </td>
                </tr>

                {/* Acordeón expandible animado */}
                <tr>
                  <td colSpan={6} className="p-0 border-none">
                    <AnimatePresence initial={false}>
                      {isExpanded ? (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.28, ease: "easeInOut" }}
                          className="overflow-hidden border-b border-[#eef0ec] bg-[#fafcfa] px-5 py-4 dark:border-[#26362b] dark:bg-[#121c15]"
                        >
                          <div className="space-y-3">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-[#66736a] dark:text-[#78c895]">
                              Contenido del pedido #{order.number}
                            </p>
                            <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                              {order.lines.map((item) => (
                                <div
                                  key={item.productId}
                                  className="flex items-center gap-2.5 rounded-lg border border-[#e5e8e3] bg-white p-2.5 shadow-2xs dark:border-[#26362b] dark:bg-card"
                                >
                                  <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-md bg-[#eef0ec] dark:bg-muted">
                                    <Image src={item.imageSrc} alt="" fill sizes="44px" className="object-cover" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-[12px] font-bold text-[#17251c] dark:text-white">
                                      {item.productName}
                                    </p>
                                    <p className="text-[11px] text-[#66736a] dark:text-[#a4b0a7]">
                                      {item.qty} unid. · {formatPEN(item.unitPriceCents / 100)}
                                    </p>
                                  </div>
                                  <p className="shrink-0 text-[12px] font-extrabold text-primary dark:text-[#78c895]">
                                    {formatPEN(item.lineTotalCents / 100)}
                                  </p>
                                </div>
                              ))}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-[11.5px] text-[#66736a] dark:text-[#a4b0a7]">
                              <div className="flex items-center gap-4">
                                {order.address ? (
                                  <span className="flex items-center gap-1.5 truncate max-w-xs">
                                    <MapPin size={13} className="text-primary" />
                                    {order.address}
                                  </span>
                                ) : null}
                                {order.shipmentTracking ? (
                                  <span className="flex items-center gap-1.5">
                                    <Truck size={13} className="text-primary" />
                                    Guía: <strong className="text-[#17251c] dark:text-white">{order.shipmentTracking}</strong>
                                  </span>
                                ) : null}
                              </div>
                              <Link
                                href={`${base}/${order.id}`}
                                className="font-bold text-primary hover:underline dark:text-[#78c895]"
                              >
                                Ir a la página completa de seguimiento →
                              </Link>
                            </div>
                          </div>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </td>
                </tr>
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ─── Tarjeta de favorito ────────────────────────────────────── */
export function FavoriteCard({ product }: { product: CatalogProduct }) {
  const { toggle } = useFavorites();
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl bg-white shadow-[0_1px_8px_rgba(0,0,0,0.08)] transition-shadow hover:shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
      <div className="relative aspect-[16/10] overflow-hidden">
        <Image
          src={product.imageSrc}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, 33vw"
          unoptimized={product.imageSrc.startsWith("https://")}
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <span
          className={cn(
            "absolute top-2.5 left-2.5 rounded-md px-2 py-1 text-[11px] font-bold text-white shadow-sm",
            product.availability === "disponible" ? "bg-[#1a7f4b]" : "bg-accent"
          )}
        >
          {product.availabilityLabel}
        </span>
        <button
          type="button"
          onClick={() => toggle(product.id)}
          aria-label={`Quitar ${product.name} de favoritos`}
          className="absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-red-500 shadow-sm hover:scale-110"
        >
          <Heart size={14} fill="currentColor" />
        </button>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-[13.5px] font-bold">
          <Link href={product.href} className="hover:text-primary">
            {product.name}
          </Link>
        </h3>
        <p className="mt-0.5 line-clamp-2 text-[12px] text-[#66736a]">{product.description}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <p className="text-[13.5px] font-bold">
            {product.price}
            {product.unit ? <span className="font-medium text-[#66736a]"> {product.unit}</span> : null}
          </p>
          <AddToCartButton productId={product.id} qty={product.minOrderQuantity ?? 1} productName={product.name} label={`Agregar ${product.name} al carrito`} />
        </div>
      </div>
    </article>
  );
}

/* ─── Banner superior con ilustración ────────────────────────── */
export function AccountBanner({
  icon,
  title,
  text,
  quote,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  quote: string;
}) {
  return (
    <section className="relative overflow-hidden rounded-xl bg-[#eef3ec] p-5 sm:p-6 dark:bg-[#1b3427]" aria-label={title}>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage: "url('/images/auth-hero.jpg')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          maskImage: "linear-gradient(to left, black, transparent 70%)",
          WebkitMaskImage: "linear-gradient(to left, black, transparent 70%)",
          opacity: 0.12,
        }}
      />
      <div className="relative flex flex-wrap items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-primary dark:bg-card dark:text-[#78c895]">
          {icon}
        </span>
        <div className="min-w-52 flex-1">
          <h2 className="font-heading text-[18px] font-bold text-[#17251c] dark:text-[#e8efe9]">{title}</h2>
          <p className="mt-0.5 text-[12.5px] text-[#475467] dark:text-[#a4b0a7]">{text}</p>
        </div>
        <blockquote className="max-w-60 rounded-lg bg-[#faf8f1] p-3.5 text-[12px] leading-snug font-medium text-[#344054] italic dark:bg-muted dark:text-[#e8efe9]">
          “{quote}”
        </blockquote>
      </div>
    </section>
  );
}
