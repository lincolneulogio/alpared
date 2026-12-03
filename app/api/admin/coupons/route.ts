import { desc, eq } from "drizzle-orm";
import { ulid } from "ulid";
import { z } from "zod";

import { requireSiteStaff } from "@/app/api/admin/site/auth";
import { db } from "@/lib/db";
import { coupons } from "@/lib/db/schema/commerce";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const couponInput = z.object({
  code: z.string().trim().min(2).max(40),
  kind: z.enum(["percent", "fixed"]),
  value: z.number().int().positive(),
  minSubtotalCents: z.number().int().min(0).default(0),
  maxUses: z.number().int().positive().nullable().default(null),
  expiresOn: isoDate.nullable().default(null),
}).strict();

function endOfPeruDay(isoDateValue: string): Date | null {
  const expiresAt = new Date(`${isoDateValue}T23:59:59.999-05:00`);
  return Number.isNaN(expiresAt.getTime()) ? null : expiresAt;
}

export async function GET() {
  const error = await requireSiteStaff({ module: "orders" });
  if (error) return error;
  const rows = await db.select().from(coupons).orderBy(desc(coupons.createdAt));
  return Response.json(rows);
}

export async function POST(request: Request) {
  const error = await requireSiteStaff({ module: "orders" });
  if (error) return error;
  const parsed = couponInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Cupón inválido" }, { status: 400 });
  if (parsed.data.kind === "percent" && parsed.data.value > 100) {
    return Response.json({ error: "El porcentaje no puede pasar de 100." }, { status: 400 });
  }
  const expiresAt = parsed.data.expiresOn ? endOfPeruDay(parsed.data.expiresOn) : null;
  if (parsed.data.expiresOn && !expiresAt) {
    return Response.json({ error: "La fecha de vencimiento no es válida." }, { status: 400 });
  }
  const [created] = await db.insert(coupons).values({
    id: ulid(),
    code: parsed.data.code.toUpperCase(),
    kind: parsed.data.kind,
    value: parsed.data.value,
    minSubtotalCents: parsed.data.minSubtotalCents,
    maxUses: parsed.data.maxUses,
    expiresAt,
  }).returning();
  return Response.json(created, { status: 201 });
}

export async function DELETE(request: Request) {
  const error = await requireSiteStaff({ module: "orders" });
  if (error) return error;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return Response.json({ error: "Falta el cupón" }, { status: 400 });
  await db.update(coupons).set({ active: false }).where(eq(coupons.id, id));
  return Response.json({ ok: true });
}
