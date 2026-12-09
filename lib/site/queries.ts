import "server-only";

import { asc, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { getActiveCatalogProductsByIds } from "@/lib/catalog/queries";
import { categories as catalogCategories } from "@/lib/db/schema/catalog";
import { siteBanners, siteConfig, siteFaqs } from "@/lib/db/schema/site";
import { culqiConfigured } from "@/lib/payments/culqi";
import { normalizeWholesalePolicy } from "@/lib/checkout/wholesale";
import {
  DEFAULT_SITE_CONTENT,
  DEFAULT_STORE_SETTINGS,
  type BannerItem,
  type FaqItem,
  type SiteContent,
  type PublicSiteSnapshot,
  type SiteSnapshot,
  type StoreSettings,
} from "@/lib/site/types";

function normalizeSettings(saved?: Partial<StoreSettings>): StoreSettings {
  // Los parámetros financieros son privados: se leen solo desde lib/finance/store.
  const { finance: _finance, ...savedSettings } = saved ?? {};
  return {
    ...DEFAULT_STORE_SETTINGS,
    ...savedSettings,
    wholesale: normalizeWholesalePolicy(savedSettings.wholesale),
    shippingZones: DEFAULT_STORE_SETTINGS.shippingZones.map((defaultZone) => {
      const savedZone = savedSettings.shippingZones?.find(({ id }) => id === defaultZone.id);
      return {
        ...defaultZone,
        ...savedZone,
        departments: Array.isArray(savedZone?.departments) ? savedZone.departments : defaultZone.departments,
      };
    }),
    paymentMethods: { ...DEFAULT_STORE_SETTINGS.paymentMethods, ...savedSettings.paymentMethods },
    mailAlerts: { ...DEFAULT_STORE_SETTINGS.mailAlerts, ...savedSettings.mailAlerts },
  };
}

export async function getStoreSettings(): Promise<StoreSettings> {
  const [config] = await db.select({ settings: siteConfig.settings }).from(siteConfig).where(eq(siteConfig.id, "default")).limit(1);
  return normalizeSettings(config?.settings);
}

export async function getSiteSnapshot(): Promise<SiteSnapshot> {
  const [[config], faqRows, bannerRows, categoryRows] = await Promise.all([
    db.select().from(siteConfig).where(eq(siteConfig.id, "default")).limit(1),
    db.select().from(siteFaqs).orderBy(asc(siteFaqs.sortOrder), asc(siteFaqs.id)),
    db.select().from(siteBanners).orderBy(asc(siteBanners.sortOrder), asc(siteBanners.id)),
    db.select({
      id: catalogCategories.id,
      name: catalogCategories.name,
      slug: catalogCategories.slug,
      description: catalogCategories.description,
      imageSrc: catalogCategories.imageSrc,
      sortOrder: catalogCategories.sortOrder,
    }).from(catalogCategories).where(eq(catalogCategories.isActive, true)).orderBy(asc(catalogCategories.sortOrder), asc(catalogCategories.name)),
  ]);

  const settings = normalizeSettings(config?.settings);
  const savedContent: Partial<SiteContent> = config?.content ?? {};
  const content: SiteContent = {
    ...DEFAULT_SITE_CONTENT,
    ...savedContent,
    testimonials: savedContent.testimonials ?? config?.settings?.testimonials ?? [],
  };
  const faqs: FaqItem[] = faqRows.map(({ id, question, answer, active, sortOrder }) => ({ id, question, answer, active, sortOrder }));
  const banners: BannerItem[] = bannerRows.map(({ id, name, location, image, sortOrder, active }) => ({ id, name, location, image, order: sortOrder, active }));
  const products = await getActiveCatalogProductsByIds(content.featuredIds);
  const productsById = new Map(products.map((product) => [product.id, product]));
  const featuredProducts = content.featuredIds.flatMap((id) => {
    const product = productsById.get(id);
    return product ? [product] : [];
  });

  return { settings, content, faqs, banners, categories: categoryRows, featuredProducts };
}

export async function getPublicSiteSnapshot(): Promise<PublicSiteSnapshot> {
  const snapshot = await getSiteSnapshot();
  const { mailAlerts: _mailAlerts, notificationEmail: _notificationEmail, ...settings } = snapshot.settings;
  return {
    ...snapshot,
    settings: {
      ...settings,
      paymentMethods: {
        ...settings.paymentMethods,
        tarjeta: settings.paymentMethods.tarjeta && culqiConfigured(),
      },
    },
    faqs: snapshot.faqs.filter((faq) => faq.active),
    banners: snapshot.banners.filter((banner) => banner.active),
  };
}
