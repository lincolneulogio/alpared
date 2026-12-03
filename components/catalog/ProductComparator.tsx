"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeftRight, ArrowRight, Check, Plus, Scale, Star, X } from "lucide-react";
import type { CatalogProduct } from "./data";

interface ProductComparatorProps {
  products: CatalogProduct[];
  initialIds?: [string | null, string | null];
}

type Slot = 0 | 1;

interface CompareRow {
  label: string;
  values: [React.ReactNode, React.ReactNode];
  /** Texto plano para detectar si ambos artículos difieren. */
  raw: [string, string];
}

const EMPTY = "—";

function stockLabel(product: CatalogProduct) {
  const stock = product.stock ?? 0;
  if (stock > 0) return `${stock} en stock`;
  return product.availability === "bajo-pedido" ? "Bajo pedido" : "Agotado";
}

function unitLabel(product: CatalogProduct) {
  return product.unit?.replace(/^\/+/, "").trim() || "unidad";
}

/** Sincroniza la selección con la URL para poder compartir la comparación. */
function syncUrl(products: CatalogProduct[], ids: [string | null, string | null]) {
  const params = new URLSearchParams();
  const [a, b] = ids.map((id) => products.find((p) => p.id === id)?.slug ?? null);
  if (a) params.set("a", a);
  if (b) params.set("b", b);
  const query = params.toString();
  window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
}

export function ProductComparator({ products, initialIds = [null, null] }: ProductComparatorProps) {
  const [ids, setIds] = useState<[string | null, string | null]>(initialIds);
  const [onlyDifferences, setOnlyDifferences] = useState(false);

  const selected = useMemo(
    () => ids.map((id) => products.find((p) => p.id === id) ?? null) as [CatalogProduct | null, CatalogProduct | null],
    [ids, products],
  );

  const grouped = useMemo(() => {
    const map = new Map<string, CatalogProduct[]>();
    for (const product of products) {
      const list = map.get(product.categoryLabel) ?? [];
      list.push(product);
      map.set(product.categoryLabel, list);
    }
    return Array.from(map.entries());
  }, [products]);

  const update = (next: [string | null, string | null]) => {
    setIds(next);
    syncUrl(products, next);
  };
  const choose = (slot: Slot, id: string | null) => update(slot === 0 ? [id, ids[1]] : [ids[0], id]);
  const swap = () => update([ids[1], ids[0]]);

  const [a, b] = selected;
  const bothSelected = Boolean(a && b);
  const cheaper: Slot | null = a && b && a.priceValue !== b.priceValue ? (a.priceValue < b.priceValue ? 0 : 1) : null;

  const rows = useMemo<CompareRow[]>(() => {
    const pair = <T,>(fn: (p: CatalogProduct) => T, fallback: T): [T, T] => [a ? fn(a) : fallback, b ? fn(b) : fallback];
    const text = (fn: (p: CatalogProduct) => string): CompareRow["raw"] => pair(fn, EMPTY);

    const base: CompareRow[] = [
      { label: "Categoría", raw: text((p) => p.categoryLabel), values: text((p) => p.categoryLabel) },
      {
        label: "Precio",
        raw: text((p) => p.price),
        values: pair<React.ReactNode>((p) => (
          <span className="text-[16px] font-bold text-[#164b2d] dark:text-[#78c895]">
            {p.price} <span className="text-[12px] font-medium text-[#66736a] dark:text-[#a4b0a7]">/ {unitLabel(p)}</span>
          </span>
        ), EMPTY),
      },
      { label: "Disponibilidad", raw: text(stockLabel), values: text(stockLabel) },
      {
        label: "Pedido mínimo",
        raw: text((p) => String(p.minOrderQuantity ?? 1)),
        values: text((p) => `${p.minOrderQuantity ?? 1} ${unitLabel(p)}`),
      },
      {
        label: "Presentaciones",
        raw: text((p) => String(p.variants?.length ?? 0)),
        values: text((p) => (p.variants?.length ? p.variants.map((v) => v.name).join(", ") : "Única")),
      },
      {
        label: "Valoración",
        raw: text((p) => (p.reviewCount ? `${p.averageRating}` : "")),
        values: pair<React.ReactNode>((p) =>
          p.reviewCount && p.averageRating != null ? (
            <span className="inline-flex items-center gap-1">
              <Star size={14} className="fill-accent text-accent" aria-hidden />
              <strong>{p.averageRating.toFixed(1)}</strong>
              <span className="text-[#66736a] dark:text-[#a4b0a7]">({p.reviewCount})</span>
            </span>
          ) : (
            <span className="text-[#66736a] dark:text-[#a4b0a7]">Sin valoraciones</span>
          ), EMPTY),
      },
    ];

    const specLabels = Array.from(new Set([...(a?.specifications ?? []), ...(b?.specifications ?? [])].map((s) => s.label)));
    const specs: CompareRow[] = specLabels.map((label) => {
      const value = (p: CatalogProduct) => p.specifications?.find((s) => s.label === label)?.value ?? EMPTY;
      return { label, raw: text(value), values: text(value) };
    });

    const highlights: CompareRow[] = a?.highlights?.length || b?.highlights?.length
      ? [{
          label: "Características",
          raw: text((p) => (p.highlights ?? []).join("|")),
          values: pair<React.ReactNode>((p) => p.highlights?.length ? (
            <ul className="space-y-1">
              {p.highlights.map((item) => (
                <li key={item} className="flex gap-1.5">
                  <Check size={14} className="mt-0.5 shrink-0 text-[#1a7f4b]" aria-hidden /> {item}
                </li>
              ))}
            </ul>
          ) : EMPTY, EMPTY),
        }]
      : [];

    return [...base, ...specs, ...highlights];
  }, [a, b]);

  const visibleRows = onlyDifferences && bothSelected ? rows.filter((row) => row.raw[0] !== row.raw[1]) : rows;

  return (
    <div className="space-y-8">
      {/* Selección de artículos */}
      <div className="relative grid gap-4 md:grid-cols-2 md:gap-6">
        {([0, 1] as const).map((slot) => (
          <ProductSlot
            key={slot}
            index={slot}
            product={selected[slot]}
            otherId={ids[slot === 0 ? 1 : 0]}
            grouped={grouped}
            cheaper={cheaper === slot}
            onChoose={(id) => choose(slot, id)}
          />
        ))}
        {bothSelected ? (
          <button
            type="button"
            onClick={swap}
            aria-label="Intercambiar artículos"
            title="Intercambiar artículos"
            className="absolute top-1/2 left-1/2 z-10 hidden h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#e5e8e3] bg-white text-[#164b2d] shadow-md transition-colors hover:bg-[#f3f7f2] md:flex dark:border-border dark:bg-card dark:text-[#78c895]"
          >
            <ArrowLeftRight size={16} />
          </button>
        ) : null}
      </div>

      {/* Tabla comparativa */}
      {a || b ? (
        <section aria-labelledby="compare-heading" className="overflow-hidden rounded-xl bg-white shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eef0ec] px-4 py-3.5 sm:px-6 dark:border-border">
            <h2 id="compare-heading" className="font-heading text-[17px] font-bold text-[#17251c] dark:text-[#e8efe9]">
              Comparación detallada
            </h2>
            {bothSelected ? (
              <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[#475467] dark:text-[#a4b0a7]">
                <input
                  type="checkbox"
                  checked={onlyDifferences}
                  onChange={(event) => setOnlyDifferences(event.target.checked)}
                  className="h-4 w-4 accent-[#164b2d]"
                />
                Mostrar solo diferencias
              </label>
            ) : null}
          </header>

          {/* Cabecera de columnas (escritorio) */}
          <div className="hidden grid-cols-[200px_1fr_1fr] border-b border-[#eef0ec] bg-[#f8faf6] text-[12px] font-bold tracking-wide text-[#66736a] uppercase md:grid dark:border-border dark:bg-white/[0.03] dark:text-[#a4b0a7]">
            <span className="px-6 py-2.5">Atributo</span>
            <span className="truncate px-6 py-2.5">{a?.name ?? "Artículo 1"}</span>
            <span className="truncate px-6 py-2.5">{b?.name ?? "Artículo 2"}</span>
          </div>

          <dl className="divide-y divide-[#eef0ec] dark:divide-border">
            {visibleRows.map((row) => {
              const differs = bothSelected && row.raw[0] !== row.raw[1];
              return (
                <div key={row.label} className="grid grid-cols-2 gap-x-4 px-4 py-3 text-[13.5px] sm:px-6 md:grid-cols-[200px_1fr_1fr] md:gap-x-0 md:px-0 md:py-0">
                  <dt className="col-span-2 mb-1.5 flex items-center gap-2 text-[11.5px] font-bold tracking-wide text-[#66736a] uppercase md:col-span-1 md:mb-0 md:bg-[#fbfcfa] md:px-6 md:py-3.5 md:text-[12.5px] md:tracking-normal md:normal-case dark:text-[#a4b0a7] md:dark:bg-white/[0.02]">
                    {row.label}
                    {differs ? <span className="h-1.5 w-1.5 rounded-full bg-accent" title="Diferente entre ambos artículos" aria-label="Diferente" /> : null}
                  </dt>
                  {row.values.map((value, index) => (
                    <dd key={index} className="min-w-0 break-words text-[#17251c] md:px-6 md:py-3.5 dark:text-[#e8efe9]">
                      {value}
                    </dd>
                  ))}
                </div>
              );
            })}
            {visibleRows.length === 0 ? (
              <p className="px-6 py-8 text-center text-[13.5px] text-[#66736a] dark:text-[#a4b0a7]">
                Estos artículos coinciden en todos los atributos.
              </p>
            ) : null}
          </dl>
        </section>
      ) : (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-[#d6ddd3] bg-white/60 px-6 py-12 text-center dark:border-border dark:bg-card/40">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#eaf2ec] text-[#164b2d] dark:bg-[#78c895]/10 dark:text-[#78c895]">
            <Scale size={22} />
          </span>
          <p className="mt-3 font-heading text-[17px] font-bold text-[#17251c] dark:text-[#e8efe9]">Elige dos artículos para empezar</p>
          <p className="mt-1 max-w-md text-[13.5px] text-[#66736a] dark:text-[#a4b0a7]">
            Verás precio, disponibilidad, pedido mínimo y especificaciones lado a lado.
          </p>
        </div>
      )}
    </div>
  );
}

interface ProductSlotProps {
  index: Slot;
  product: CatalogProduct | null;
  otherId: string | null;
  grouped: [string, CatalogProduct[]][];
  cheaper: boolean;
  onChoose: (id: string | null) => void;
}

function ProductSlot({ index, product, otherId, grouped, cheaper, onChoose }: ProductSlotProps) {
  const selectId = `compare-slot-${index}`;
  const picker = (
    <select
      id={selectId}
      value={product?.id ?? ""}
      onChange={(event) => onChoose(event.target.value || null)}
      className="w-full rounded-lg border border-[#e5e8e3] bg-[#fafafa] px-3 py-2.5 text-[13.5px] text-[#17251c] focus:border-[#164b2d]/50 focus:bg-white focus:outline-none dark:border-border dark:bg-background dark:text-[#e8efe9]"
    >
      <option value="">{product ? "Cambiar artículo…" : "Selecciona un artículo…"}</option>
      {grouped.map(([category, items]) => (
        <optgroup key={category} label={category}>
          {items.map((item) => (
            <option key={item.id} value={item.id} disabled={item.id === otherId}>
              {item.name} · {item.price}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );

  if (!product) {
    return (
      <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#d6ddd3] bg-white/70 p-6 text-center dark:border-border dark:bg-card/40">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#eaf2ec] text-[#164b2d] dark:bg-[#78c895]/10 dark:text-[#78c895]">
          <Plus size={20} />
        </span>
        <label htmlFor={selectId} className="mt-3 text-[14px] font-bold text-[#17251c] dark:text-[#e8efe9]">
          Artículo {index + 1}
        </label>
        <p className="mt-1 mb-4 text-[12.5px] text-[#66736a] dark:text-[#a4b0a7]">Elige un artículo del catálogo</p>
        <div className="w-full max-w-sm">{picker}</div>
      </div>
    );
  }

  return (
    <article className="flex flex-col overflow-hidden rounded-xl bg-white shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card">
      <div className="relative aspect-[16/9] overflow-hidden bg-[#eef0ec] dark:bg-muted">
        <Image
          src={product.imageSrc}
          alt={product.name}
          fill
          sizes="(max-width: 768px) 100vw, 560px"
          unoptimized={product.imageSrc.startsWith("https://")}
          className="object-cover"
        />
        <span className="absolute top-2.5 left-2.5 rounded-md bg-primary px-2 py-1 text-[11px] font-bold text-white shadow-sm">
          {product.categoryLabel}
        </span>
        {cheaper ? (
          <span className="absolute bottom-2.5 left-2.5 rounded-full bg-[#1a7f4b] px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
            Mejor precio
          </span>
        ) : null}
        <button
          type="button"
          onClick={() => onChoose(null)}
          aria-label={`Quitar ${product.name} de la comparación`}
          className="absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#344054] shadow-sm transition-colors hover:text-red-600"
        >
          <X size={15} />
        </button>
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="font-heading text-[18px] leading-tight font-bold text-[#17251c] dark:text-[#e8efe9]">{product.name}</h3>
        <p className="mt-1 line-clamp-2 text-[12.5px] text-[#66736a] dark:text-[#a4b0a7]">{product.description}</p>
        <p className="mt-3 text-[22px] font-bold text-[#164b2d] dark:text-[#78c895]">
          {product.price}
          <span className="text-[13px] font-medium text-[#66736a] dark:text-[#a4b0a7]"> / {unitLabel(product)}</span>
        </p>
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <label htmlFor={selectId} className="sr-only">Cambiar artículo {index + 1}</label>
          <div className="min-w-0 flex-1">{picker}</div>
          <Link
            href={product.href}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-primary-hover"
          >
            Ver ficha <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </article>
  );
}
