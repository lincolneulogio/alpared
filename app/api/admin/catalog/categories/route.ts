import { asc, count, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";

import { requireSiteStaff } from "@/lib/admin/server-auth";
import { isUniqueViolation } from "@/lib/admin/db-errors";
import { db } from "@/lib/db";
import { categories, products } from "@/lib/db/schema/catalog";
import { isSafeImageSource } from "@/lib/site/image-source";
import { onlyProvided } from "@/lib/validations/partial-update";

const categoryInput = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000).nullable().optional(),
  imageSrc: z.string().trim().min(1).max(1000).refine(isSafeImageSource),
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

const ACCESS = { module: "categories" } as const;
// El listado también lo usa el formulario de artículos del catálogo.
const READ_ACCESS = { module: ["categories", "products"] } as const;

function makeSlug(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function GET() {
  const authError = await requireSiteStaff(READ_ACCESS);
  if (authError) return authError;
  const rows = await db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.name));
  const counts = await db.select({ categoryId: products.categoryId }).from(products);
  const countByCategory = new Map<string, number>();
  for (const row of counts) countByCategory.set(row.categoryId, (countByCategory.get(row.categoryId) ?? 0) + 1);
  return NextResponse.json(rows.map((category) => ({ ...category, productCount: countByCategory.get(category.id) ?? 0 })));
}

export async function POST(request: Request) {
  const authError = await requireSiteStaff(ACCESS);
  if (authError) return authError;
  const parsed = categoryInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Datos de categoría inválidos", details: parsed.error.flatten() }, { status: 400 });
  const input = parsed.data;
  const slug = makeSlug(input.name);
  const id = input.id?.trim() || slug;
  try {
    const [created] = await db.insert(categories).values({
      id, name: input.name, slug, description: input.description || null,
      imageSrc: input.imageSrc, sortOrder: input.sortOrder, isActive: input.isActive,
    }).returning();
    return NextResponse.json({ ...created, productCount: 0 }, { status: 201 });
  } catch (error) {
    if (isUniqueViolation(error)) return NextResponse.json({ error: "Ya existe una categoría con ese nombre o código" }, { status: 409 });
    throw error;
  }
}

export async function PATCH(request: Request) {
  const authError = await requireSiteStaff(ACCESS);
  if (authError) return authError;
  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : "";
  const parsed = categoryInput.omit({ id: true }).partial().safeParse(body);
  const input = parsed.success ? onlyProvided(parsed.data, body) : {};
  if (!id || !parsed.success || Object.keys(input).length === 0) {
    return NextResponse.json({ error: "Datos de actualización inválidos", details: parsed.success ? undefined : parsed.error.flatten() }, { status: 400 });
  }
  const update = {
    ...(input.name !== undefined ? { name: input.name, slug: makeSlug(input.name) } : {}),
    ...(input.description !== undefined ? { description: input.description || null } : {}),
    ...(input.imageSrc !== undefined ? { imageSrc: input.imageSrc } : {}),
    ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
    ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
  };
  try {
    const [updated] = await db.update(categories).set(update).where(eq(categories.id, id)).returning();
    if (!updated) return NextResponse.json({ error: "Categoría no encontrada" }, { status: 404 });
    const [productCount] = await db.select({ value: count() }).from(products).where(eq(products.categoryId, id));
    return NextResponse.json({ ...updated, productCount: productCount.value });
  } catch (error) {
    if (isUniqueViolation(error)) return NextResponse.json({ error: "Ya existe una categoría con ese nombre" }, { status: 409 });
    throw error;
  }
}

export async function DELETE(request: Request) {
  const authError = await requireSiteStaff(ACCESS);
  if (authError) return authError;
  const body = await request.json().catch(() => null);
  if (typeof body?.id !== "string" || !body.id) return NextResponse.json({ error: "Falta el identificador" }, { status: 400 });
  const [inUse] = await db.select({ id: products.id }).from(products).where(eq(products.categoryId, body.id)).limit(1);
  if (inUse) return NextResponse.json({ error: "No se puede eliminar una categoría con artículos asociados" }, { status: 409 });
  const [deleted] = await db.delete(categories).where(eq(categories.id, body.id)).returning({ id: categories.id });
  return deleted ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Categoría no encontrada" }, { status: 404 });
}
