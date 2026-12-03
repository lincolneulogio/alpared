import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";

import { getSiteStaffSession, requireSiteStaff } from "@/app/api/admin/site/auth";
import { db } from "@/lib/db";
import { categories, products } from "@/lib/db/schema/catalog";
import { siteConfig } from "@/lib/db/schema/site";
import { getSiteSnapshot } from "@/lib/site/queries";
import { isSafeImageSource } from "@/lib/site/image-source";
import { PERU_DEPARTMENTS } from "@/lib/site/types";

const imageInput = z.string().trim().min(1).max(1000).refine(isSafeImageSource);
const highlightInput = z.object({
  title: z.string().trim().min(1).max(160),
  subtitle: z.string().trim().min(1).max(300),
}).strict();
const milestoneInput = z.object({
  year: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(160),
  text: z.string().trim().min(1).max(1000),
}).strict();
const contentInput = z.object({
  heroTitle: z.string().trim().min(1).max(160),
  heroSubtitle: z.string().trim().min(1).max(1000),
  heroImage: imageInput,
  announcement: z.string().trim().max(300),
  featuredIds: z.array(z.string().trim().min(1).max(128)).max(4).refine((ids) => new Set(ids).size === ids.length),
  heroStats: z.array(highlightInput).max(6),
  aboutTitle: z.string().trim().min(1).max(200),
  aboutFeatures: z.array(highlightInput).max(8),
  aboutMilestones: z.array(milestoneInput).max(8),
  essenceTitle: z.string().trim().min(1).max(200),
  essenceDescription: z.string().trim().min(1).max(3000),
  essenceCards: z.array(highlightInput).max(8),
  visitTitle: z.string().trim().min(1).max(200),
  visitDescription: z.string().trim().min(1).max(2000),
  impactTitle: z.string().trim().min(1).max(200),
  impactSubtitle: z.string().trim().max(200),
  impactItems: z.array(highlightInput).max(8),
  testimonialsEyebrow: z.string().trim().max(120),
  testimonialsTitle: z.string().trim().min(1).max(200),
  testimonialsSubtitle: z.string().trim().max(500),
  testimonials: z.array(z.object({
    id: z.string().trim().min(1).max(128),
    contactName: z.string().trim().min(1).max(160),
    quote: z.string().trim().min(1).max(1000),
    rating: z.number().int().min(1).max(5),
    role: z.string().trim().max(160),
    companyName: z.string().trim().max(160),
    companyLogo: z.string().trim().max(1000).refine((value) => value === "" || isSafeImageSource(value)),
    country: z.string().trim().max(80),
    active: z.boolean(),
  }).strict()).max(20),
  history: z.string().trim().max(5000),
  mission: z.string().trim().max(3000),
  contactEmail: z.string().trim().max(254).refine((value) => value === "" || z.string().email().safeParse(value).success),
  contactPhone: z.string().trim().max(40),
  contactHours: z.string().trim().min(1).max(300),
  facebook: z.string().trim().max(500).refine((value) => value === "" || /^https:\/\//i.test(value)),
  instagram: z.string().trim().max(500).refine((value) => value === "" || /^https:\/\//i.test(value)),
  tiktok: z.string().trim().max(500).refine((value) => value === "" || /^https:\/\//i.test(value)),
  terms: z.string().trim().max(10000),
  privacy: z.string().trim().max(10000),
  shippingInfo: z.string().trim().max(5000),
}).strict();
const shippingZonesInput = z.array(z.object({
  id: z.enum(["lima-callao", "centro", "resto", "recojo"]),
  name: z.string().trim().min(1).max(160),
  cost: z.number().finite().min(0).max(100_000),
  days: z.string().trim().min(1).max(160),
  departments: z.array(z.enum(PERU_DEPARTMENTS)).max(PERU_DEPARTMENTS.length).refine(
    (departments) => new Set(departments).size === departments.length,
    { message: "No repitas departamentos en una zona" },
  ),
}).strict()).length(4).refine(
  (zones) => new Set(zones.map(({ id }) => id)).size === 4,
  { message: "Debe existir exactamente una tarifa por cada zona", path: [] },
).refine(
  (zones) => {
    const assigned = zones.filter(({ id }) => id !== "recojo").flatMap(({ departments }) => departments);
    const pickup = zones.find(({ id }) => id === "recojo");
    return new Set(assigned).size === assigned.length && pickup?.departments.length === 0;
  },
  { message: "Cada departamento puede estar en una sola zona y recojo no tiene cobertura nacional", path: ["departments"] },
);
const testimonialInput = z.object({
  id: z.string().trim().min(1).max(128),
  companyName: z.string().trim().min(1).max(160),
  companyLogo: imageInput,
  quote: z.string().trim().min(1).max(1000),
  contactName: z.string().trim().min(1).max(160),
  role: z.string().trim().min(1).max(160),
  rating: z.number().int().min(1).max(5),
  country: z.string().trim().min(1).max(80),
}).strict();
const whatsappMessagesInput = z.object({
  greeting: z.string().trim().min(1).max(500),
  product: z.string().trim().min(1).max(500),
  general: z.string().trim().min(1).max(500),
}).strict();
const settingsInput = z.object({
  storeName: z.string().trim().min(1).max(160),
  whatsapp: z.string().trim().min(7).max(40).refine((value) => value.replace(/\D/g, "").length >= 7),
  email: z.string().trim().email().max(254),
  address: z.string().trim().max(500),
  shippingNational: z.number().finite().min(0).max(100_000),
  shippingZones: shippingZonesInput,
  freeShippingThreshold: z.number().finite().gt(0).max(10_000_000).nullable(),
  freePickupNote: z.string().trim().max(500),
  announcement: z.string().trim().max(300),
  yapeNumber: z.string().trim().max(80),
  yapeHolder: z.string().trim().max(160),
  bcpAccount: z.string().trim().max(160),
  paymentInstructions: z.string().trim().max(2000),
  paymentMethods: z.object({ yape: z.boolean(), transferencia: z.boolean(), efectivo: z.boolean(), tarjeta: z.boolean() }).strict(),
  legalName: z.string().trim().min(1).max(160),
  ruc: z.string().trim().max(11),
  boletaSeries: z.string().trim().min(1).max(8),
  facturaSeries: z.string().trim().min(1).max(8),
  mailAlerts: z.object({ orders: z.boolean(), payments: z.boolean(), stock: z.boolean() }).strict(),
  notificationEmail: z.string().trim().email().max(254),
  testimonials: z.array(testimonialInput).max(20).optional(),
  whatsappMessages: whatsappMessagesInput.optional(),
}).strict().refine(
  (settings) => Object.values(settings.paymentMethods).some(Boolean),
  { message: "Debe quedar habilitado al menos un método de pago", path: ["paymentMethods"] },
);
const patchInput = z.union([
  z.object({ kind: z.literal("content"), content: contentInput }).strict(),
  z.object({ kind: z.literal("settings"), settings: settingsInput }).strict(),
  z.object({ kind: z.literal("shippingZones"), shippingZones: shippingZonesInput }).strict(),
]);

export async function GET() {
  const { role, error } = await getSiteStaffSession({ module: ["site", "orders"] });
  if (error) return error;
  const snapshot = await getSiteSnapshot();
  const response = role === "SUPERADMIN" ? snapshot : {
    ...snapshot,
    settings: {
      ...snapshot.settings,
      notificationEmail: "",
      mailAlerts: { orders: false, payments: false, stock: false },
    },
  };
  return Response.json(response, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  const parsed = patchInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Datos inválidos", details: parsed.error.flatten() }, { status: 400 });

  const error = await requireSiteStaff(
    parsed.data.kind === "content"
      ? { module: "site" }
      : parsed.data.kind === "shippingZones"
        ? { module: "orders" }
        : true,
  );
  if (error) return error;

  const current = await getSiteSnapshot();
  if (parsed.data.kind === "content" && parsed.data.content.featuredIds.length > 0) {
    const activeProducts = await db
      .select({ id: products.id })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(and(
        inArray(products.id, parsed.data.content.featuredIds),
        eq(products.isActive, true),
        eq(categories.isActive, true),
      ));
    if (activeProducts.length !== parsed.data.content.featuredIds.length) {
      return Response.json({ error: "Los destacados deben estar publicados y disponibles en el catálogo" }, { status: 400 });
    }
  }

  const settings = parsed.data.kind === "settings"
    ? parsed.data.settings
    : parsed.data.kind === "shippingZones"
      ? { ...current.settings, shippingZones: parsed.data.shippingZones }
      : current.settings;
  const content = parsed.data.kind === "content" ? parsed.data.content : current.content;
  await db.insert(siteConfig).values({ id: "default", settings, content })
    .onConflictDoUpdate({
      target: siteConfig.id,
      set: parsed.data.kind === "content" ? { content } : { settings },
    });

  return Response.json(await getSiteSnapshot(), { headers: { "Cache-Control": "no-store" } });
}
