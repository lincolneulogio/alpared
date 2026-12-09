"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CatalogCard, type CatalogProduct } from "@/components/catalog";
import { SectionEyebrow } from "@/components/home";
import { cn } from "@/lib/utils";


type Tab = "todos" | "disponible" | "bajo-pedido";

const TABS: { value: Tab; label: string }[] = [
  { value: "todos", label: "Todos" },
  { value: "disponible", label: "Disponibles" },
  { value: "bajo-pedido", label: "Bajo pedido" },
];

/** Ejemplares disponibles con filtro por disponibilidad. */
export function CamelidosCatalog({ products }: { products: CatalogProduct[] }) {
  const [tab, setTab] = useState<Tab>("todos");

  const visible = useMemo(
    () => (tab === "todos" ? products : products.filter((p) => p.availability === tab)),
    [products, tab]
  );

  return (
    <section id="catalogo-camelidos" className="scroll-mt-24 bg-[#eef0e4] py-14 lg:py-20 dark:bg-[#141e18]" aria-label="Ejemplares disponibles">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        <SectionEyebrow>Ejemplares y lotes</SectionEyebrow>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-[28px] font-bold text-primary sm:text-[32px] dark:text-[#78c895]">
              Camélidos disponibles
            </h2>
            <p className="mt-1 text-[13.5px] text-[#475467] dark:text-[#a4b0a7]" aria-live="polite">
              {visible.length} resultado{visible.length === 1 ? "" : "s"} · precios con flete incluido, exonerados de IGV.
            </p>
          </div>
          <div className="flex w-full max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-white p-1 shadow-sm sm:w-auto dark:bg-card" role="tablist" aria-label="Filtrar por disponibilidad">
            {TABS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={tab === value}
                onClick={() => setTab(value)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-[12.5px] font-semibold whitespace-nowrap transition-colors",
                  tab === value ? "bg-primary text-white" : "text-[#66736a] hover:text-primary dark:text-[#a4b0a7] dark:hover:text-[#78c895]"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((product) => (
            <CatalogCard key={product.id} product={product} />
          ))}
        </div>

        <div className="mt-8 flex justify-center">
          <Link
            href="/catalogo"
            className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-primary-hover"
          >
            Ver catálogo completo
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </section>
  );
}
