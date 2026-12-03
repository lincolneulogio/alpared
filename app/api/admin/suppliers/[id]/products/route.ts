import { desc, eq } from "drizzle-orm";
import { ulid } from "ulid";
import { z } from "zod";

import { getSiteStaffSession } from "@/app/api/admin/site/auth";
import { db } from "@/lib/db";
import { auditLog } from "@/lib/db/schema/audit";
import { suppliers, supplierProducts } from "@/lib/db/schema/suppliers";
import { onlyProvided } from "@/lib/validations/partial-update";

const productInput = z.object({
  type: z.string().trim().min(1).max(50),
  name: z.string().trim().min(1).max(160),
  costCents: z.number().int().positive(),
  availableQuantity: z.number().int().nonnegative().nullable().default(null),
  notes: z.string().trim().max(1000).default(""),
  isActive: z.boolean().default(true),
}).strict();

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await getSiteStaffSession({ module: "suppliers" });
  if (error) return error;

  const { id } = await params;
  const rows = await db
    .select()
    .from(supplierProducts)
    .where(eq(supplierProducts.supplierId, id))
    .orderBy(desc(supplierProducts.createdAt));

  return Response.json(rows, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await getSiteStaffSession({ module: "suppliers" });
  if (error) return error;

  const { id: supplierId } = await params;
  const [supplier] = await db.select({ name: suppliers.name }).from(suppliers).where(eq(suppliers.id, supplierId)).limit(1);
  if (!supplier) return Response.json({ error: "Proveedor no encontrado" }, { status: 404 });

  const parsed = productInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Datos del artículo inválidos" }, { status: 400 });

  const result = await db.transaction(async (tx) => {
    const [product] = await tx.insert(supplierProducts).values({
      id: ulid(),
      supplierId,
      ...parsed.data,
    }).returning();

    await tx.insert(auditLog).values({
      id: ulid(),
      actorId: session.user.id,
      actorName: session.user.name,
      action: `Agregó artículo "${parsed.data.name}" al proveedor ${supplier.name}`,
      module: "Proveedores",
    });

    return product;
  });

  return Response.json(result, { status: 201 });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await getSiteStaffSession({ module: "suppliers" });
  if (error) return error;

  const { id: supplierId } = await params;
  const body = await request.json().catch(() => null);
  const parsed = productInput.partial().extend({ productId: z.string().trim().min(1).max(128) }).safeParse(body);
  if (!parsed.success) return Response.json({ error: "Datos del artículo inválidos" }, { status: 400 });

  const { productId, ...parsedValues } = parsed.data;
  const values = onlyProvided(parsedValues, body);
  if (Object.keys(values).length === 0) return Response.json({ error: "No hay cambios para guardar" }, { status: 400 });
  const [product] = await db.select().from(supplierProducts).where(eq(supplierProducts.id, productId)).limit(1);
  if (!product || product.supplierId !== supplierId) {
    return Response.json({ error: "Artículo no encontrado" }, { status: 404 });
  }

  const result = await db.transaction(async (tx) => {
    const [updated] = await tx.update(supplierProducts).set(values).where(eq(supplierProducts.id, productId)).returning();

    await tx.insert(auditLog).values({
      id: ulid(),
      actorId: session.user.id,
      actorName: session.user.name,
      action: `Actualizó artículo "${updated.name}"`,
      module: "Proveedores",
    });

    return updated;
  });

  return Response.json(result);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await getSiteStaffSession({ module: "suppliers" });
  if (error) return error;

  const { id: supplierId } = await params;
  const parsed = z.object({ productId: z.string().trim().min(1).max(128) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "ID de artículo inválido" }, { status: 400 });

  const [product] = await db.select().from(supplierProducts).where(eq(supplierProducts.id, parsed.data.productId)).limit(1);
  if (!product || product.supplierId !== supplierId) {
    return Response.json({ error: "Artículo no encontrado" }, { status: 404 });
  }

  await db.transaction(async (tx) => {
    await tx.delete(supplierProducts).where(eq(supplierProducts.id, parsed.data.productId));

    await tx.insert(auditLog).values({
      id: ulid(),
      actorId: session.user.id,
      actorName: session.user.name,
      action: `Eliminó artículo "${product.name}"`,
      module: "Proveedores",
    });
  });

  return Response.json({ ok: true });
}
