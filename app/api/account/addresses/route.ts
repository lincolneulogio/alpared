import { and, eq } from "drizzle-orm";
import { ulid } from "ulid";
import { z } from "zod";

import { db } from "@/lib/db";
import { userAddresses } from "@/lib/db/schema/account";
import { isValidUbigeo } from "@/lib/geo/ubigeo";
import { requireCustomerSession } from "../auth";

const addressInput = z.object({
  id: z.string().optional(),
  label: z.string().trim().min(1).max(80).default("Casa"),
  address: z.string().trim().min(5).max(500),
  district: z.string().trim().min(1).max(100),
  province: z.string().trim().min(1).max(100),
  department: z.string().trim().min(1).max(100),
  principal: z.boolean().default(false),
}).strict().superRefine((address, context) => {
  if (!isValidUbigeo(address.department, address.province, address.district)) {
    context.addIssue({
      code: "custom",
      path: ["district"],
      message: "La ubicación seleccionada no es válida",
    });
  }
});

export async function GET() {
  const { session, error } = await requireCustomerSession();
  if (error) return error;

  const rows = await db
    .select()
    .from(userAddresses)
    .where(eq(userAddresses.userId, session.user.id))
    .orderBy(userAddresses.createdAt);

  return Response.json(rows);
}

export async function POST(request: Request) {
  const { session, error } = await requireCustomerSession();
  if (error) return error;

  const parsed = addressInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Datos de dirección inválidos", details: parsed.error.flatten() }, { status: 400 });
  }

  const { principal, ...rest } = parsed.data;
  const id = ulid();

  const [row] = await db.transaction(async (tx) => {
    const [existingAddress] = await tx
      .select({ id: userAddresses.id })
      .from(userAddresses)
      .where(eq(userAddresses.userId, session.user.id))
      .limit(1);
    const shouldBePrincipal = principal || !existingAddress;

    if (shouldBePrincipal) {
      await tx
        .update(userAddresses)
        .set({ principal: false })
        .where(eq(userAddresses.userId, session.user.id));
    }
    return tx
      .insert(userAddresses)
      .values({ id, userId: session.user.id, principal: shouldBePrincipal, ...rest })
      .returning();
  });

  return Response.json(row, { status: 201 });
}

export async function PUT(request: Request) {
  const { session, error } = await requireCustomerSession();
  if (error) return error;

  const parsed = addressInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Datos de dirección inválidos", details: parsed.error.flatten() }, { status: 400 });
  }

  if (!parsed.data.id) {
    return Response.json({ error: "ID de dirección requerido" }, { status: 400 });
  }

  const { id, principal, ...rest } = parsed.data;

  const row = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: userAddresses.id })
      .from(userAddresses)
      .where(and(eq(userAddresses.id, id), eq(userAddresses.userId, session.user.id)))
      .limit(1);

    if (!existing) return null;

    if (principal) {
      await tx
        .update(userAddresses)
        .set({ principal: false })
        .where(eq(userAddresses.userId, session.user.id));
    }

    const [updated] = await tx
      .update(userAddresses)
      .set({ principal, ...rest })
      .where(and(eq(userAddresses.id, id), eq(userAddresses.userId, session.user.id)))
      .returning();
    return updated ?? null;
  });

  if (!row) return Response.json({ error: "Dirección no encontrada" }, { status: 404 });
  return Response.json(row);
}

export async function DELETE(request: Request) {
  const { session, error } = await requireCustomerSession();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return Response.json({ error: "ID requerido" }, { status: 400 });

  await db.transaction(async (tx) => {
    const [address] = await tx
      .select({ principal: userAddresses.principal })
      .from(userAddresses)
      .where(and(eq(userAddresses.id, id), eq(userAddresses.userId, session.user.id)))
      .limit(1);

    await tx
      .delete(userAddresses)
      .where(and(eq(userAddresses.id, id), eq(userAddresses.userId, session.user.id)));

    if (address?.principal) {
      const [nextAddress] = await tx
        .select({ id: userAddresses.id })
        .from(userAddresses)
        .where(eq(userAddresses.userId, session.user.id))
        .orderBy(userAddresses.createdAt)
        .limit(1);
      if (nextAddress) {
        await tx
          .update(userAddresses)
          .set({ principal: true })
          .where(and(eq(userAddresses.id, nextAddress.id), eq(userAddresses.userId, session.user.id)));
      }
    }
  });

  return new Response(null, { status: 204 });
}
