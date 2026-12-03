import {
  DEFAULT_BANNERS,
  DEFAULT_FAQS,
  DEFAULT_SITE_CONTENT,
  DEFAULT_STORE_SETTINGS,
} from "@/lib/site/types";

export type { BannerItem, FaqItem, SiteContent, StoreSettings } from "@/lib/site/types";
export * from "@/lib/admin/sales-analytics";

/* ─── Valores iniciales transferidos al almacenamiento persistente ── */
export const SETTINGS_SEED = DEFAULT_STORE_SETTINGS;
export const CONTENT_SEED = DEFAULT_SITE_CONTENT;
export const FAQ_SEED = DEFAULT_FAQS;
export const BANNERS_SEED = DEFAULT_BANNERS;

export interface AuditEntry {
  id: string;
  user: string;
  action: string;
  module: string;
  date: string;
}
