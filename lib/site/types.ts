import type { CatalogProduct } from "@/components/catalog/data";
import { DEFAULT_WHOLESALE_POLICY, type WholesalePolicy } from "@/lib/checkout/wholesale";
import type { FinanceSettings } from "@/lib/finance/settings";

import presentationCopy from "./presentation-copy.json";

export type PaymentMethod = "yape" | "transferencia" | "efectivo" | "tarjeta";
export type ShippingZoneId = "lima-callao" | "centro" | "resto" | "recojo";

export const PERU_DEPARTMENTS = [
  "Amazonas", "Áncash", "Apurímac", "Arequipa", "Ayacucho", "Cajamarca", "Callao", "Cusco",
  "Huancavelica", "Huánuco", "Ica", "Junín", "La Libertad", "Lambayeque", "Lima", "Loreto",
  "Madre de Dios", "Moquegua", "Pasco", "Piura", "Puno", "San Martín", "Tacna", "Tumbes", "Ucayali",
] as const;

export interface ShippingZone {
  id: ShippingZoneId;
  name: string;
  cost: number;
  days: string;
  departments: string[];
}

export interface StoreSettings {
  storeName: string;
  whatsapp: string;
  email: string;
  address: string;
  shippingNational: number;
  shippingZones: ShippingZone[];
  freeShippingThreshold: number | null;
  freePickupNote: string;
  announcement: string;
  yapeNumber: string;
  yapeHolder: string;
  bcpAccount: string;
  paymentInstructions: string;
  paymentMethods: Record<PaymentMethod, boolean>;
  legalName: string;
  ruc: string;
  boletaSeries: string;
  facturaSeries: string;
  mailAlerts: { orders: boolean; payments: boolean; stock: boolean };
  notificationEmail: string;
  /** Ubicación anterior de los testimonios; ahora viven en SiteContent. */
  testimonials?: Testimonial[];
  whatsappMessages?: { greeting: string; product: string; general: string };
  /** Descuento mayorista por animal (público: lo ve el comprador). */
  wholesale: WholesalePolicy;
  /**
   * Parámetros financieros privados. Solo los leen y escriben
   * `lib/finance/store.ts`; nunca viajan en el snapshot del sitio.
   */
  finance?: FinanceSettings;
}

export interface Testimonial {
  id: string;
  contactName: string;
  quote: string;
  rating: number;
  role: string;
  companyName: string;
  companyLogo: string;
  country: string;
  active?: boolean;
}

export interface SiteHighlight {
  title: string;
  subtitle: string;
}

export interface SiteMilestone {
  year: string;
  title: string;
  text: string;
}

export interface SiteContent {
  heroTitle: string;
  heroSubtitle: string;
  heroImage: string;
  announcement: string;
  featuredIds: string[];
  heroStats: SiteHighlight[];
  aboutTitle: string;
  aboutFeatures: SiteHighlight[];
  aboutMilestones: SiteMilestone[];
  essenceTitle: string;
  essenceDescription: string;
  essenceCards: SiteHighlight[];
  visitTitle: string;
  visitDescription: string;
  impactTitle: string;
  impactSubtitle: string;
  impactItems: SiteHighlight[];
  testimonialsEyebrow: string;
  testimonialsTitle: string;
  testimonialsSubtitle: string;
  testimonials: Testimonial[];
  history: string;
  mission: string;
  contactEmail: string;
  contactPhone: string;
  contactHours: string;
  facebook: string;
  instagram: string;
  tiktok: string;
  terms: string;
  privacy: string;
  shippingInfo: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  active: boolean;
  sortOrder: number;
}

export interface BannerItem {
  id: string;
  name: string;
  location: string;
  image: string;
  order: number;
  active: boolean;
}

export interface StorefrontCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageSrc: string;
  sortOrder: number;
}

export interface SiteSnapshot {
  settings: StoreSettings;
  content: SiteContent;
  faqs: FaqItem[];
  banners: BannerItem[];
  categories: StorefrontCategory[];
  featuredProducts: CatalogProduct[];
}

export type PublicStoreSettings = Omit<StoreSettings, "mailAlerts" | "notificationEmail" | "finance">;
export type PublicSiteSnapshot = Omit<SiteSnapshot, "settings"> & { settings: PublicStoreSettings };

export const DEFAULT_SHIPPING_ZONES: ShippingZone[] = [
  { id: "lima-callao", name: "Lima y Callao", cost: 25, days: "2 – 4 días hábiles", departments: ["Lima", "Callao"] },
  { id: "centro", name: "Centro", cost: 20, days: "2 – 5 días hábiles", departments: ["Pasco", "Junín", "Huánuco"] },
  {
    id: "resto",
    name: "Resto del país",
    cost: 30,
    days: "3 – 7 días hábiles",
    departments: PERU_DEPARTMENTS.filter((department) => !["Lima", "Callao", "Pasco", "Junín", "Huánuco"].includes(department)),
  },
  { id: "recojo", name: "Recojo coordinado", cost: 0, days: "Coordinar por WhatsApp", departments: [] },
];

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: presentationCopy.settings.storeName,
  whatsapp: "51963852741",
  email: "contacto@alpared.pe",
  address: "Los Andes de Pucará, Huayllay, Cerro de Pasco",
  shippingNational: 25,
  shippingZones: DEFAULT_SHIPPING_ZONES,
  freeShippingThreshold: 500,
  freePickupNote: presentationCopy.settings.freePickupNote,
  announcement: presentationCopy.settings.announcement,
  yapeNumber: "963 852 741",
  yapeHolder: "AlpaRed SAC",
  bcpAccount: "193-45678901-2-34",
  paymentInstructions: "Envía tu comprobante por WhatsApp para confirmar tu pedido.",
  paymentMethods: { yape: true, transferencia: true, efectivo: false, tarjeta: true },
  legalName: "AndesGanadero S.A.C.",
  ruc: "",
  boletaSeries: "B001",
  facturaSeries: "F001",
  mailAlerts: { orders: true, payments: true, stock: false },
  notificationEmail: "notificaciones@alpared.pe",
  wholesale: DEFAULT_WHOLESALE_POLICY,
};

/**
 * Textos de presentación (inicio, Nosotros, términos, privacidad): salen de
 * presentation-copy.json, que también usa scripts/db/update-site-copy.mjs para
 * llevarlos a la base de datos.
 */
export const DEFAULT_SITE_CONTENT: SiteContent = {
  ...presentationCopy.content,
  heroImage: "/images/auth-hero.jpg",
  featuredIds: ["alpaca-huacaya", "ovino-corriedale"],
  testimonialsEyebrow: "Lo que dicen de nosotros",
  testimonialsTitle: "Nuestros primeros clientes",
  testimonialsSubtitle: "Estamos comenzando y cada cliente cuenta. Esto es lo que opinan quienes ya confiaron en AlpaRed.",
  testimonials: [],
  contactEmail: "contacto@alpared.pe",
  contactPhone: "+51 963 852 741",
  contactHours: "Lunes a sábado: 8:00 a.m. – 6:00 p.m. · Domingo: previa coordinación.",
  facebook: "https://facebook.com/alpared",
  instagram: "https://instagram.com/alpared",
  tiktok: "https://tiktok.com/@alpared",
};

export const DEFAULT_FAQS: FaqItem[] = presentationCopy.faqs.map((faq) => ({ ...faq, active: true }));

export const DEFAULT_BANNERS: BannerItem[] = [
  { id: "b1", name: "Hero principal", location: "Inicio", image: "/images/auth-hero.jpg", order: 1, active: true },
  { id: "b2", name: "Catálogo", location: "Catálogo", image: "/images/auth-hero.jpg", order: 2, active: true },
  { id: "b3", name: "Atención personalizada", location: "Contacto", image: "/images/auth-hero.jpg", order: 3, active: false },
];
