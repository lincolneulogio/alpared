import "server-only";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { env } from "@/lib/env";
import { account, authBootstrap, session, staffInvitation, user, verification } from "@/lib/db/schema/auth";
import { auditLog } from "@/lib/db/schema/audit";
import { adminModulePermissions } from "@/lib/db/schema/admin-permissions";
import { categories, productReviews, productVariants, products } from "@/lib/db/schema/catalog";
import { orderItems, orders } from "@/lib/db/schema/orders";
import { inventoryMovements, inventorySettings } from "@/lib/db/schema/inventory";
import { adminNotificationReads, userAddresses, userFavorites, userNotifications, userPrefs } from "@/lib/db/schema/account";
import { siteBanners, siteConfig, siteFaqs } from "@/lib/db/schema/site";
import { contactMessages, newsletterCampaigns, newsletterSubscriptions } from "@/lib/db/schema/leads";
import { cartItems, carts, coupons, fiscalSeries, newsletterDeliveries } from "@/lib/db/schema/commerce";
import { supplierProducts, suppliers } from "@/lib/db/schema/suppliers";
import { rateLimitBuckets } from "@/lib/db/schema/rate-limit";

// En Vercel (Fluid Compute) cada instancia mantiene su propio pool: pocas
// conexiones, cerradas al quedar inactivas; el pooler de Neon hace el resto.
const client = postgres(env.DATABASE_URL, {
  max: 5,
  idle_timeout: 20,
  prepare: false,
});

export const db = drizzle(client, {
  schema: {
    account,
    authBootstrap,
    session,
    staffInvitation,
    user,
    auditLog,
    adminModulePermissions,
    verification,
    categories,
    productReviews,
    productVariants,
    products,
    orders,
    orderItems,
    inventoryMovements,
    inventorySettings,
    userAddresses,
    userFavorites,
    userNotifications,
    adminNotificationReads,
    userPrefs,
    siteConfig,
    siteFaqs,
    siteBanners,
    contactMessages,
    newsletterSubscriptions,
    newsletterCampaigns,
    newsletterDeliveries,
    coupons,
    carts,
    cartItems,
    fiscalSeries,
    suppliers,
    supplierProducts,
    rateLimitBuckets,
  },
});
export type Database = typeof db;
