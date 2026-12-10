import { asc, eq } from "drizzle-orm";
import { ulid } from "ulid";
import { z } from "zod";

import { getSiteStaffSession } from "@/lib/admin/server-auth";
import { db } from "@/lib/db";
import { auditLog } from "@/lib/db/schema/audit";
import { products } from "@/lib/db/schema/catalog";
import { orderItems } from "@/lib/db/schema/orders";
import { suppliers } from "@/lib/db/schema/suppliers";
import { invalidInput } from "@/lib/validations/errors";

const supplierInput = z.object({
  name: z.string().trim().min(2).max(160),
  phone: z.string().trim().max(40),
  email: z.union([z.literal(""), z.string().trim().email().max(254)]),
  location: z.string().trim().max(300),
  notes: z.string().trim().max(2000),
  isActive: z.boolean(),
}).strict();

// El catálogo lee el listado para asignar el proveedor de cada artículo.
export async function GET() {
  const { error } = await getSiteStaffSession({ permission: ["suppliers.view", "suppliers.create", "suppliers.update", "suppliers.delete", "catalog.products.view", "catalog.products.create", "catalog.products.update"] });
  if (error) return error;
  const rows = await db.select().from(suppliers).orderBy(asc(suppliers.name));
  return Response.json(rows, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const { session, error } = await getSiteStaffSession({ permission: "suppliers.create" });
  if (error) return error;
  const parsed = supplierInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidInput(parsed.error);

  const result = await db.transaction(async (tx) => {
    const [supplier] = await tx.insert(suppliers).values({ id: ulid(), ...parsed.data }).returning();
    await tx.insert(auditLog).values({
      id: ulid(),
      actorId: session.user.id,
      actorName: session.user.name,
      action: `Registró al proveedor ${supplier.name}`,
      module: "Proveedores",
    });
    return supplier;
  });
  return Response.json(result, { status: 201 });
}

export async function PUT(request: Request) {
  const { session, error } = await getSiteStaffSession({ permission: "suppliers.update" });
  if (error) return error;
  const parsed = supplierInput.extend({ id: z.string().trim().min(1).max(128) })
    .safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidInput(parsed.error);
  const { id, ...values } = parsed.data;

  const result = await db.transaction(async (tx) => {
    const [supplier] = await tx.update(suppliers).set(values).where(eq(suppliers.id, id)).returning();
    if (!supplier) return null;
    await tx.insert(auditLog).values({
      id: ulid(),
      actorId: session.user.id,
      actorName: session.user.name,
      action: `Actualizó al proveedor ${supplier.name}`,
      module: "Proveedores",
    });
    return supplier;
  });
  if (!result) return Response.json({ error: "Proveedor no encontrado" }, { status: 404 });
  return Response.json(result);
}

export async function DELETE(request: Request) {
  const { session, error } = await getSiteStaffSession({ permission: "suppliers.delete" });
  if (error) return error;

  const parsed = z.object({ id: z.string().trim().min(1).max(128) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "ID de proveedor inválido" }, { status: 400 });

  const result = await db.transaction(async (tx) => {
    const [supplier] = await tx.select().from(suppliers).where(eq(suppliers.id, parsed.data.id)).limit(1);
    if (!supplier) return null;

    // products y order_items apuntan al proveedor con ON DELETE RESTRICT.
    const [inUse] = await tx.select({ id: products.id }).from(products)
      .where(eq(products.supplierId, supplier.id)).limit(1);
    const [inOrders] = await tx.select({ id: orderItems.id }).from(orderItems)
      .where(eq(orderItems.supplierId, supplier.id)).limit(1);
    if (inUse || inOrders) return "in-use" as const;

    await tx.delete(suppliers).where(eq(suppliers.id, parsed.data.id));

    await tx.insert(auditLog).values({
      id: ulid(),
      actorId: session.user.id,
      actorName: session.user.name,
      action: `Eliminó proveedor ${supplier.name}`,
      module: "Proveedores",
    });
    return supplier;
  });

  if (!result) return Response.json({ error: "Proveedor no encontrado" }, { status: 404 });
  if (result === "in-use") {
    return Response.json({
      error: "El proveedor tiene artículos en el catálogo o pedidos registrados. Desactívalo en lugar de eliminarlo.",
    }, { status: 409 });
  }
  return Response.json({ ok: true });
}
