"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Heart } from "lucide-react";
import type { CatalogProduct } from "@/components/catalog/data";
import { AccountBanner, AccountShell, FavoriteCard, useFavorites } from "@/components/cuenta";
import { api } from "@/lib/http";
import { countItems } from "@/lib/catalog/terminology";

type Sort = "recientes" | "precio-menor" | "precio-mayor" | "nombre";

export default function FavoritosPage() {
  const { favorites, isLoading: favoritesLoading } = useFavorites();
  const [sort, setSort] = useState<Sort>("recientes");
  const { data: favoriteProducts = [], isPending, isError, refetch } = useQuery({
    queryKey: ["catalog", "favorite-products", favorites],
    queryFn: async () => {
      const batches: string[][] = [];
      for (let index = 0; index < favorites.length; index += 50) {
        batches.push(favorites.slice(index, index + 50));
      }

      const productsByBatch = await Promise.all(
        batches.map((batch) => {
          const searchParams = new URLSearchParams();
          batch.forEach((id) => searchParams.append("id", id));
          return api.get("catalog/products", { searchParams }).json<CatalogProduct[]>();
        }),
      );
      return productsByBatch.flat();
    },
    enabled: favorites.length > 0,
  });

  const products = useMemo(() => {
    const productsById = new Map(favoriteProducts.map((product) => [product.id, product]));
    const list = favorites.flatMap((id) => {
      const product = productsById.get(id);
      return product ? [product] : [];
    });
    switch (sort) {
      case "precio-menor":
        return [...list].sort((a, b) => a.priceValue - b.priceValue);
      case "precio-mayor":
        return [...list].sort((a, b) => b.priceValue - a.priceValue);
      case "nombre":
        return [...list].sort((a, b) => a.name.localeCompare(b.name, "es"));
      default:
        return list;
    }
  }, [favorites, favoriteProducts, sort]);

  return (
    <AccountShell
      crumbs={[{ label: "Inicio", href: "/" }, { label: "Mi cuenta", href: "/mi-cuenta" }, { label: "Mis favoritos" }]}
      title="Mis favoritos"
      subtitle="Guarda tus artículos favoritos para encontrarlos fácilmente."
    >
      <div className="space-y-5">
        <AccountBanner
          icon={<Heart size={22} />}
          title="Mis favoritos"
          text="Aquí encontrarás los artículos que guardaste para comprarlos más tarde."
          quote="Ovinos y camélidos de los Andes peruanos, en un solo lugar."
        />

        <div className="flex items-center justify-between gap-3">
          <p className="text-[13.5px] font-bold" aria-live="polite">
            {favoritesLoading || (isPending && favorites.length > 0)
              ? "Cargando favoritos…"
              : `${countItems(products.length)} ${products.length === 1 ? "guardado" : "guardados"}`}
          </p>
          <label className="flex items-center gap-2 text-[12.5px] text-[#66736a] dark:text-[#a4b0a7]">
            Ordenar por:
            <span className="relative">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                className="appearance-none rounded-lg border border-[#e5e8e3] bg-white py-2 pr-9 pl-3 text-[12.5px] font-semibold text-[#17251c] focus:border-primary focus:outline-none dark:bg-card dark:text-[#e8efe9] dark:border-[#304036]"
              >
                <option value="recientes">Más recientes</option>
                <option value="precio-menor">Menor precio</option>
                <option value="precio-mayor">Mayor precio</option>
                <option value="nombre">Nombre A–Z</option>
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2" />
            </span>
          </label>
        </div>

        {favoritesLoading || (isPending && favorites.length > 0) ? (
          <p className="rounded-xl bg-white p-10 text-center text-[13px] text-[#66736a] shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:text-[#a4b0a7] dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]">
            Cargando tus favoritos…
          </p>
        ) : favorites.length === 0 ? (
          <div className="rounded-xl bg-white p-10 text-center shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]">
            <Heart size={36} className="mx-auto text-[#c9cfcb]" />
            <p className="mt-3 font-heading text-[18px] font-bold">Aún no tienes favoritos</p>
            <p className="mt-1 text-[13px] text-[#66736a] dark:text-[#a4b0a7]">
              Toca el corazón en cualquier artículo para guardarlo aquí.
            </p>
            <Link
              href="/catalogo"
              className="mt-4 inline-block rounded-lg bg-primary px-5 py-2.5 text-[13px] font-bold text-white hover:bg-primary-hover"
            >
              Explorar catálogo
            </Link>
          </div>
        ) : isError ? (
          <div className="rounded-xl bg-white p-10 text-center shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]">
            <p className="font-heading text-[18px] font-bold">No se pudieron cargar tus favoritos</p>
            <p className="mt-1 text-[13px] text-[#66736a] dark:text-[#a4b0a7]">Inténtalo de nuevo en unos momentos.</p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-4 rounded-lg bg-primary px-5 py-2.5 text-[13px] font-bold text-white hover:bg-primary-hover"
            >
              Reintentar
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-xl bg-white p-10 text-center shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]">
            <p className="font-heading text-[18px] font-bold">No hay artículos disponibles</p>
            <p className="mt-1 text-[13px] text-[#66736a] dark:text-[#a4b0a7]">
              Los artículos guardados ya no están activos en el catálogo.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {products.map((p) => (
              <FavoriteCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </AccountShell>
  );
}
