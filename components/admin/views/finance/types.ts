import type { WholesalePolicy } from "@/lib/checkout/wholesale";
import type { FinanceSettings } from "@/lib/finance/settings";
import type { IncomeStatement } from "@/lib/finance/statement";
import type { TreasuryPosition } from "@/lib/finance/treasury";
import { formatPEN } from "@/lib/currency";

export interface FinanceResponse {
  month: string;
  statement: IncomeStatement;
  treasury: TreasuryPosition;
  settings: FinanceSettings;
  wholesale: WholesalePolicy;
}

/** Mes actual (AAAA-MM) en hora de Lima (UTC-5). */
export function limaMonth(): string {
  return new Date(Date.now() - 5 * 3_600_000).toISOString().slice(0, 7);
}

export function pen(cents: number): string {
  return formatPEN(cents / 100);
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

/** Importe en soles escrito por el usuario → céntimos; null si es inválido. */
export function inputToCents(value: string): number | null {
  const amount = Number(value.replace(",", "."));
  if (!value.trim() || !Number.isFinite(amount) || amount < 0) return null;
  return Math.round(amount * 100);
}
