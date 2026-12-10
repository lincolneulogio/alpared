import { NextResponse } from "next/server";

import { requireSiteStaff } from "@/lib/admin/server-auth";
import { totalFixedCostsCents } from "@/lib/finance/settings";
import { getFinanceSettings } from "@/lib/finance/store";

export async function GET() {
  const authError = await requireSiteStaff({ module: "products" });
  if (authError) return authError;

  const settings = await getFinanceSettings();
  return NextResponse.json({
    fixedCostsCents: totalFixedCostsCents(settings),
    logisticsPerAnimalCents: settings.logisticsPerAnimalCents,
    incomeTaxRate: settings.incomeTaxRate,
  }, { headers: { "Cache-Control": "no-store" } });
}
