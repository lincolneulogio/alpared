import { and, eq, inArray } from "drizzle-orm";

import { db } from "@/lib/db";
import { categories, products } from "@/lib/db/schema/catalog";
import { siteConfig } from "@/lib/db/schema/site";
import type { SiteSnapshot } from "@/lib/site/types";
import type { SitePatch } from "@/lib/admin/site/schemas";

export const FEATURED_NOT_PUBLISHED_ERROR =
  "Los destacados deben estar publicados y disponibles en el catálogo";

/** Cada tipo de cambio exige un permiso distinto; `true` = solo SUPERADMIN. */
export function requirementForPatch(patch: SitePatch) {
  if (patch.kind === "content") return { module: "site" } as const;
  if (patch.kind === "shippingZones") return { module: "orders" } as const;
  return true;
}

export async function areFeaturedProductsPublished(featuredIds: string[]): Promise<boolean> {
  if (featuredIds.length === 0) return true;
  const activeProducts = await db
    .select({ id: products.id })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(inArray(products.id, featuredIds), eq(products.isActive, true), eq(categories.isActive, true)));
  return activeProducts.length === featuredIds.length;
}

export async function saveSitePatch(patch: SitePatch, current: SiteSnapshot): Promise<void> {
  const settings = patch.kind === "settings"
    ? patch.settings
    : patch.kind === "shippingZones"
      ? { ...current.settings, shippingZones: patch.shippingZones }
      : current.settings;
  const content = patch.kind === "content" ? patch.content : current.content;
  await db.insert(siteConfig).values({ id: "default", settings, content })
    .onConflictDoUpdate({
      target: siteConfig.id,
      set: patch.kind === "content" ? { content } : { settings },
    });
}
