import "server-only";

import { createHash } from "node:crypto";
import { lt, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { rateLimitBuckets } from "@/lib/db/schema/rate-limit";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

/**
 * Límite de peticiones por ventana fija, compartido entre instancias.
 * Los contadores viven en Postgres (Neon): la memoria de cada función de
 * Vercel no sirve porque cada instancia llevaría su propia cuenta.
 */

export interface RateLimitRule {
  readonly name: string;
  readonly limit: number;
  readonly windowMs: number;
}

export interface RateLimitResult {
  readonly allowed: boolean;
  readonly retryAfterSeconds: number;
}

/** Incrementa el contador de `key` y devuelve el valor tras el incremento. */
export type RateLimitStore = (key: string, windowMs: number) => Promise<{ count: number; resetAt: Date }>;

const MINUTE = 60_000;

export const RATE_LIMITS = {
  contact: { name: "contact", limit: 5, windowMs: 15 * MINUTE },
  newsletter: { name: "newsletter", limit: 10, windowMs: 60 * MINUTE },
  newsletterUnsubscribe: { name: "newsletter-unsubscribe", limit: 20, windowMs: 60 * MINUTE },
  staffInvitation: { name: "staff-invitation", limit: 10, windowMs: 15 * MINUTE },
  stockAlert: { name: "stock-alert", limit: 10, windowMs: 60 * MINUTE },
} as const satisfies Record<string, RateLimitRule>;

/** Probabilidad de purgar contadores vencidos al abrir una ventana nueva. */
const CLEANUP_PROBABILITY = 0.02;

export function clientIp(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded;
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return request.headers.get("cf-connecting-ip")?.trim() || null;
}

/** Hash con secreto: la tabla nunca guarda la IP ni el correo en claro. */
export function hashIdentifier(scope: string, identifier: string): string {
  return createHash("sha256").update(`${env.BETTER_AUTH_SECRET}:${scope}:${identifier}`).digest("hex");
}

export function rateLimitDecision(
  rule: RateLimitRule,
  bucket: { count: number; resetAt: Date },
  now: number = Date.now(),
): RateLimitResult {
  const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt.getTime() - now) / 1000));
  return { allowed: bucket.count <= rule.limit, retryAfterSeconds };
}

const postgresStore: RateLimitStore = async (key, windowMs) => {
  const resetAt = sql`now() + make_interval(secs => ${windowMs / 1000})`;
  const expired = sql`${rateLimitBuckets.resetAt} <= now()`;
  const [row] = await db.insert(rateLimitBuckets)
    .values({ key, count: 1, resetAt })
    .onConflictDoUpdate({
      target: rateLimitBuckets.key,
      set: {
        count: sql`CASE WHEN ${expired} THEN 1 ELSE ${rateLimitBuckets.count} + 1 END`,
        resetAt: sql`CASE WHEN ${expired} THEN excluded.reset_at ELSE ${rateLimitBuckets.resetAt} END`,
      },
    })
    .returning({ count: rateLimitBuckets.count, resetAt: rateLimitBuckets.resetAt });
  if (row.count === 1 && Math.random() < CLEANUP_PROBABILITY) {
    await db.delete(rateLimitBuckets).where(lt(rateLimitBuckets.resetAt, new Date()));
  }
  return row;
};

export async function consumeRateLimit(
  rule: RateLimitRule,
  identifier: string,
  store: RateLimitStore = postgresStore,
): Promise<RateLimitResult> {
  const bucket = await store(hashIdentifier(rule.name, identifier), rule.windowMs);
  return rateLimitDecision(rule, bucket);
}

/**
 * Aplica `rule` a la IP de la petición. Devuelve la respuesta 429 si se superó
 * el límite, o `null` para continuar. Si el almacén falla se deja pasar la
 * petición (fail-open): un fallo de la base no debe tumbar formularios públicos.
 */
export async function enforceRateLimit(
  request: Request,
  rule: RateLimitRule,
  store: RateLimitStore = postgresStore,
): Promise<Response | null> {
  const identifier = clientIp(request) ?? "unknown";
  let result: RateLimitResult;
  try {
    result = await consumeRateLimit(rule, identifier, store);
  } catch (error) {
    logger.warn("No se pudo comprobar el límite de peticiones", {
      rule: rule.name,
      cause: error instanceof Error ? error.message : "error",
    });
    return null;
  }
  if (result.allowed) return null;
  return Response.json(
    { error: "Demasiadas solicitudes. Espera unos minutos antes de intentarlo de nuevo." },
    { status: 429, headers: { "Retry-After": String(result.retryAfterSeconds) } },
  );
}
