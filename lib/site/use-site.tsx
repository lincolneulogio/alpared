"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/http";
import { bannersForSlot, DEFAULT_SITE_IMAGE, type BannerSlotId } from "@/lib/site/banner-slots";
import type { BannerItem, FaqItem, PublicSiteSnapshot, ShippingZone, SiteContent, SiteSnapshot, StoreSettings } from "@/lib/site/types";

const SiteContext = createContext<PublicSiteSnapshot | null>(null);

export function SiteProvider({ snapshot, children }: { snapshot: PublicSiteSnapshot; children: ReactNode }) {
  return <SiteContext.Provider value={snapshot}>{children}</SiteContext.Provider>;
}

export function useSiteSnapshot(): PublicSiteSnapshot {
  const snapshot = useContext(SiteContext);
  if (!snapshot) throw new Error("useSiteSnapshot debe usarse dentro del layout público");
  return snapshot;
}

const SITE_QUERY_KEY = ["admin", "site"] as const;

export function useAdminSite() {
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery<SiteSnapshot>({
    queryKey: SITE_QUERY_KEY,
    queryFn: () => api.get("admin/site", { cache: "no-store" }).json<SiteSnapshot>(),
    staleTime: 15_000,
  });
  const { data: catalogProducts = [] } = useQuery<{ id: string; name: string; isActive: boolean }[]>({
    queryKey: [...SITE_QUERY_KEY, "catalog-products"],
    queryFn: () => api.get("admin/catalog/products", { cache: "no-store" }).json(),
    staleTime: 30_000,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: SITE_QUERY_KEY });

  const { mutateAsync: saveContent } = useMutation({
    mutationFn: (content: SiteContent) => api.patch("admin/site", { json: { kind: "content", content } }).json<SiteSnapshot>(),
    onSuccess: (snapshot) => queryClient.setQueryData(SITE_QUERY_KEY, snapshot),
  });
  const { mutateAsync: saveSettings } = useMutation({
    mutationFn: (settings: StoreSettings) => api.patch("admin/site", { json: { kind: "settings", settings } }).json<SiteSnapshot>(),
    onSuccess: (snapshot) => queryClient.setQueryData(SITE_QUERY_KEY, snapshot),
  });
  const { mutateAsync: saveShippingZones } = useMutation({
    mutationFn: (shippingZones: ShippingZone[]) => api.patch("admin/site", { json: { kind: "shippingZones", shippingZones } }).json<SiteSnapshot>(),
    onSuccess: (snapshot) => queryClient.setQueryData(SITE_QUERY_KEY, snapshot),
  });
  const { mutateAsync: saveFaq } = useMutation({
    mutationFn: (faq: FaqItem) => faq.id.startsWith("f-")
      ? api.post("admin/site/faqs", { json: { question: faq.question, answer: faq.answer, active: faq.active } }).json<FaqItem>()
      : api.patch("admin/site/faqs", { json: faq }).json<FaqItem>(),
    onSettled: refresh,
  });
  const { mutateAsync: removeFaq } = useMutation({
    mutationFn: (id: string) => api.delete("admin/site/faqs", { json: { id } }),
    onSettled: refresh,
  });
  const { mutateAsync: saveBanner } = useMutation({
    mutationFn: ({ banner, isNew }: { banner: BannerItem; isNew: boolean }) => isNew
      ? api.post("admin/site/banners", { json: banner }).json<BannerItem>()
      : api.patch("admin/site/banners", { json: banner }).json<BannerItem>(),
    onSettled: refresh,
  });
  const { mutateAsync: removeBanner } = useMutation({
    mutationFn: (id: string) => api.delete("admin/site/banners", { json: { id } }),
    onSettled: refresh,
  });

  return {
    ...data,
    availableProducts: catalogProducts.filter((product) => product.isActive),
    isLoading,
    error,
    saveContent,
    saveSettings,
    saveShippingZones,
    saveFaq,
    removeFaq,
    saveBanner,
    removeBanner,
  };
}

/**
 * Imagen del espacio `slot` (Panel → Banners). Si no hay banner activo para ese
 * espacio usa la imagen general del sitio, así nada queda vacío.
 */
export function useBannerImage(slot: BannerSlotId): { image: string; alt: string | null } {
  const { banners, content } = useSiteSnapshot();
  const banner = bannersForSlot(banners, slot)[0];
  return { image: banner?.image ?? content.heroImage ?? DEFAULT_SITE_IMAGE, alt: banner?.name ?? null };
}
