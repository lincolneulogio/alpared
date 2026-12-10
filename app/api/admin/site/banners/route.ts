import { asc, eq } from "drizzle-orm";
import { ulid } from "ulid";
import { z } from "zod";

import { requireSiteStaff } from "@/lib/admin/server-auth";
import { db } from "@/lib/db";
import { siteBanners } from "@/lib/db/schema/site";
import { BANNER_SLOT_IDS } from "@/lib/site/banner-slots";
import { isSafeImageSource } from "@/lib/site/image-source";
import { onlyProvided } from "@/lib/validations/partial-update";
import { invalidInput } from "@/lib/validations/errors";

const imageInput = z.string().trim().min(1).max(1000).refine(isSafeImageSource);
const bannerInput = z.object({
  id: z.string().trim().min(1).max(80).regex(/^[a-zA-Z0-9_-]+$/).optional(),
  name: z.string().trim().min(1).max(160),
  location: z.enum(BANNER_SLOT_IDS),
  image: imageInput,
  order: z.number().int().min(1).max(1000),
  active: z.boolean().default(true),
}).strict();

const READ_ACCESS = { permission: ["site.banners.view", "site.banners.update"] } as const;
const WRITE_ACCESS = { permission: "site.banners.update" } as const;

export async function GET() {
  const error = await requireSiteStaff(READ_ACCESS);
  if (error) return error;
  const rows = await db.select().from(siteBanners).orderBy(asc(siteBanners.sortOrder), asc(siteBanners.id));
  return Response.json(rows.map(({ id, name, location, image, sortOrder, active }) => ({ id, name, location, image, order: sortOrder, active })), { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const error = await requireSiteStaff(WRITE_ACCESS);
  if (error) return error;
  const parsed = bannerInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidInput(parsed.error);

  const [banner] = await db.insert(siteBanners).values({
    id: parsed.data.id ?? ulid(),
    name: parsed.data.name,
    location: parsed.data.location,
    image: parsed.data.image,
    sortOrder: parsed.data.order,
    active: parsed.data.active,
  }).returning();
  return Response.json({ id: banner.id, name: banner.name, location: banner.location, image: banner.image, order: banner.sortOrder, active: banner.active }, { status: 201 });
}

export async function PATCH(request: Request) {
  const error = await requireSiteStaff(WRITE_ACCESS);
  if (error) return error;
  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id.trim() : "";
  // El panel envía el banner completo, id incluido; se separa antes de validar
  // porque el esquema es estricto y rechazaría el campo id.
  const { id: _id, ...input } = body && typeof body === "object" ? body : {};
  const parsed = bannerInput.omit({ id: true }).partial().safeParse(input);
  const provided = parsed.success ? onlyProvided(parsed.data, input) : {};
  if (!id || !parsed.success || Object.keys(provided).length === 0) {
    return Response.json(
      { error: "Actualización de banner inválida", details: parsed.success ? undefined : parsed.error.flatten() },
      { status: 400 },
    );
  }
  const { order, ...fields } = provided;
  const [banner] = await db.update(siteBanners).set({ ...fields, ...(order !== undefined ? { sortOrder: order } : {}) }).where(eq(siteBanners.id, id)).returning();
  if (!banner) return Response.json({ error: "Banner no encontrado" }, { status: 404 });
  return Response.json({ id: banner.id, name: banner.name, location: banner.location, image: banner.image, order: banner.sortOrder, active: banner.active });
}

export async function DELETE(request: Request) {
  const error = await requireSiteStaff(WRITE_ACCESS);
  if (error) return error;
  const body = await request.json().catch(() => null);
  if (typeof body?.id !== "string" || !body.id.trim()) return Response.json({ error: "Falta el identificador" }, { status: 400 });
  const [deleted] = await db.delete(siteBanners).where(eq(siteBanners.id, body.id.trim())).returning({ id: siteBanners.id });
  return deleted ? Response.json({ ok: true }) : Response.json({ error: "Banner no encontrado" }, { status: 404 });
}
