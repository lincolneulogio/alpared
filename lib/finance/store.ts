import "server-only";

import { eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { siteConfig } from "@/lib/db/schema/site";
import type { WholesalePolicy } from "@/lib/checkout/wholesale";
import { normalizeFinanceSettings, type FinanceSettings } from "@/lib/finance/settings";
import { DEFAULT_SITE_CONTENT, DEFAULT_STORE_SETTINGS } from "@/lib/site/types";

/** Valor guardado tal cual, para conservarlo al reescribir la configuración. */
export async function getRawFinanceSettings(): Promise<FinanceSettings | undefined> {
  const [row] = await db.select({ finance: sql<unknown>`${siteConfig.settings} -> 'finance'` })
    .from(siteConfig).where(eq(siteConfig.id, "default")).limit(1);
  return row?.finance ? normalizeFinanceSettings(row.finance) : undefined;
}

export async function getFinanceSettings(): Promise<FinanceSettings> {
  return normalizeFinanceSettings(await getRawFinanceSettings());
}

/**
 * Guarda los parámetros financieros y el descuento mayorista sin tocar el
 * resto de la configuración. Si la tienda aún no se configuró, crea la fila.
 */
export async function saveFinanceSettings(finance: FinanceSettings, wholesale: WholesalePolicy): Promise<void> {
  const patch = JSON.stringify({ finance, wholesale });
  await db.insert(siteConfig)
    .values({
      id: "default",
      settings: { ...DEFAULT_STORE_SETTINGS, finance, wholesale },
      content: DEFAULT_SITE_CONTENT,
    })
    .onConflictDoUpdate({
      target: siteConfig.id,
      set: { settings: sql`${siteConfig.settings} || ${patch}::jsonb` },
    });
}
