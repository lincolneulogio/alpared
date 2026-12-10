import { ulid } from "ulid";
import { z } from "zod";

import { getSiteStaffSession } from "@/lib/admin/server-auth";
import { db } from "@/lib/db";
import { auditLog } from "@/lib/db/schema/audit";
import { buildFinanceReport } from "@/lib/finance/report";
import { getFinanceSettings, saveFinanceSettings } from "@/lib/finance/store";
import { getStoreSettings } from "@/lib/site/queries";
import { invalidInput } from "@/lib/validations/errors";

const VIEW_ACCESS = { permission: ["finance.view", "finance.update"] } as const;
const noStore = { "Cache-Control": "no-store" };

const monthInput = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

const settingsInput = z.object({
  finance: z.object({
    fixedCosts: z.array(z.object({
      id: z.string().trim().min(1).max(64),
      label: z.string().trim().min(1).max(120),
      amountCents: z.number().int().min(0).max(100_000_000),
    }).strict()).max(30),
    logisticsPerAnimalCents: z.number().int().min(0).max(10_000_000),
    incomeTaxRate: z.number().min(0).max(100),
  }).strict(),
  wholesale: z.object({
    minAnimals: z.number().int().min(0).max(1_000_000),
    discountPerAnimalCents: z.number().int().min(0).max(10_000_000),
  }).strict(),
}).strict();

function currentMonth(): string {
  // Mes en hora de Lima (UTC-5).
  return new Date(Date.now() - 5 * 3_600_000).toISOString().slice(0, 7);
}

export async function GET(request: Request): Promise<Response> {
  const { error } = await getSiteStaffSession(VIEW_ACCESS);
  if (error) return error;
  const requested = new URL(request.url).searchParams.get("month");
  const month = requested ?? currentMonth();
  if (!monthInput.safeParse(month).success) {
    return Response.json({ error: "Mes inválido. Usa el formato AAAA-MM." }, { status: 400 });
  }
  const [finance, store] = await Promise.all([getFinanceSettings(), getStoreSettings()]);
  const report = await buildFinanceReport(month, finance);
  return Response.json({ ...report, settings: finance, wholesale: store.wholesale }, { headers: noStore });
}

export async function PUT(request: Request): Promise<Response> {
  const { session, error } = await getSiteStaffSession({ permission: "finance.update" });
  if (error) return error;
  const parsed = settingsInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return invalidInput(parsed.error);
  }
  await saveFinanceSettings(parsed.data.finance, parsed.data.wholesale);
  await db.insert(auditLog).values({
    id: ulid(), actorId: session.user.id, actorName: session.user.name,
    action: "Actualizó los parámetros financieros (costos fijos, flete, impuesto y descuento mayorista)",
    module: "Finanzas",
  });
  return Response.json({ ok: true });
}
