import "server-only";

import { and, isNotNull, lt } from "drizzle-orm";

import { NOTIFIED_ALERT_RETENTION_DAYS } from "@/lib/catalog/stock-alerts";
import { db } from "@/lib/db";
import { session, verification } from "@/lib/db/schema/auth";
import { stockAlerts } from "@/lib/db/schema/catalog";
import { rateLimitBuckets } from "@/lib/db/schema/rate-limit";

export interface CleanupResult {
  sessions: number;
  verifications: number;
  rateLimitBuckets: number;
  stockAlerts: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Borra datos vencidos que ya no sirven: sesiones, códigos de verificación, contadores y avisos enviados. */
export async function runCleanup(now = new Date()): Promise<CleanupResult> {
  const [sessions, verifications, buckets, alerts] = await Promise.all([
    db.delete(session).where(lt(session.expiresAt, now)).returning({ id: session.id }),
    db.delete(verification).where(lt(verification.expiresAt, now)).returning({ id: verification.id }),
    db.delete(rateLimitBuckets).where(lt(rateLimitBuckets.resetAt, now)).returning({ key: rateLimitBuckets.key }),
    db.delete(stockAlerts)
      .where(and(isNotNull(stockAlerts.notifiedAt), lt(stockAlerts.notifiedAt, new Date(now.getTime() - NOTIFIED_ALERT_RETENTION_DAYS * DAY_MS))))
      .returning({ id: stockAlerts.id }),
  ]);
  return { sessions: sessions.length, verifications: verifications.length, rateLimitBuckets: buckets.length, stockAlerts: alerts.length };
}
