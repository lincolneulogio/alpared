import "server-only";

import { createHash } from "node:crypto";
import { and, count, eq, gte, sql, type SQL } from "drizzle-orm";

import { env } from "@/lib/env";
import { orders } from "@/lib/db/schema/orders";
import type { DbTransaction } from "@/lib/orders/db-transaction";

const SHORT_WINDOW_MS = 15 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const DEVELOPMENT_LIMITS = {
  emailShort: 25,
  emailHour: 100,
  ipHour: 150,
} as const;
const PRODUCTION_LIMITS = {
  emailShort: 3,
  emailHour: 5,
  ipHour: 8,
} as const;

export class CheckoutRateLimitError extends Error {
  constructor() {
    super("Demasiados pedidos en poco tiempo. Espera unos minutos antes de intentar de nuevo.");
    this.name = "CheckoutRateLimitError";
  }
}

export function clientIp(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded;
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const cloudflareIp = request.headers.get("cf-connecting-ip")?.trim();
  return cloudflareIp || null;
}

export function checkoutIpHash(ip: string): string {
  return createHash("sha256").update(`${env.BETTER_AUTH_SECRET}:${ip}`).digest("hex");
}

async function recentOrders(tx: DbTransaction, since: Date, match: SQL) {
  const [row] = await tx
    .select({ total: count() })
    .from(orders)
    .where(and(gte(orders.createdAt, since), match));
  return Number(row?.total ?? 0);
}

export async function assertCheckoutAllowed(
  tx: DbTransaction,
  input: { email: string; ipHash: string | null },
): Promise<void> {
  const limits = env.NODE_ENV === "production" ? PRODUCTION_LIMITS : DEVELOPMENT_LIMITS;
  const email = input.email.trim().toLowerCase();
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`checkout-email:${email}`}))`);
  if (input.ipHash) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`checkout-ip:${input.ipHash}`}))`);
  }

  const now = Date.now();
  const emailMatch = sql`lower(${orders.buyerEmail}) = ${email}`;
  const shortCount = await recentOrders(tx, new Date(now - SHORT_WINDOW_MS), emailMatch);
  if (shortCount >= limits.emailShort) throw new CheckoutRateLimitError();

  const hourCount = await recentOrders(tx, new Date(now - HOUR_MS), emailMatch);
  if (hourCount >= limits.emailHour) throw new CheckoutRateLimitError();

  if (!input.ipHash) return;
  const ipCount = await recentOrders(
    tx,
    new Date(now - HOUR_MS),
    eq(orders.checkoutIpHash, input.ipHash),
  );
  if (ipCount >= limits.ipHour) throw new CheckoutRateLimitError();
}
