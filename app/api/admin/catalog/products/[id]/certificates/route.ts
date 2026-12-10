import { and, asc, eq } from "drizzle-orm";
import { ulid } from "ulid";
import { UTApi } from "uploadthing/server";
import { z } from "zod";

import { recordAudit } from "@/lib/admin/audit";
import { getSiteStaffSession } from "@/lib/admin/server-auth";
import { CERTIFICATE_TYPES, certificateTypeLabel, isCertificateKeyFor, isUploadedFileUrl } from "@/lib/catalog/certificates";
import { db } from "@/lib/db";
import { productCertificates, products } from "@/lib/db/schema/catalog";
import { logger } from "@/lib/logger";
import { invalidInput } from "@/lib/validations/errors";

const utapi = new UTApi({ defaultKeyType: "customId" });
const MAX_CERTIFICATES = 20;

const certificateInput = z.object({
  name: z.string().trim().min(2).max(120),
  type: z.enum(CERTIFICATE_TYPES),
  fileKey: z.string().trim().min(1).max(400),
  url: z.string().trim().max(1000).refine(isUploadedFileUrl, "El archivo debe subirse desde el panel."),
}).strict();

type RouteContext = { params: Promise<{ id: string }> };

async function staffSession() {
  const { session, error } = await getSiteStaffSession({ permission: "catalog.products.update" });
  if (error) return { session: null, error };
  if (!session) return { session: null, error: Response.json({ error: "No autorizado" }, { status: 401 }) };
  return { session, error: null };
}

async function productName(id: string): Promise<string | null> {
  const [product] = await db.select({ name: products.name }).from(products).where(eq(products.id, id)).limit(1);
  return product?.name ?? null;
}

export async function GET(_request: Request, { params }: RouteContext) {
  const { error } = await staffSession();
  if (error) return error;
  const { id } = await params;
  const rows = await db.select().from(productCertificates)
    .where(eq(productCertificates.productId, id))
    .orderBy(asc(productCertificates.createdAt));
  return Response.json(rows, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request, { params }: RouteContext) {
  const { session, error } = await staffSession();
  if (error) return error;
  const { id } = await params;
  const parsed = certificateInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidInput(parsed.error);
  if (!isCertificateKeyFor(parsed.data.fileKey, id)) {
    return Response.json({ error: "El archivo no corresponde a este artículo." }, { status: 400 });
  }

  const name = await productName(id);
  if (!name) return Response.json({ error: "Artículo no encontrado" }, { status: 404 });
  const existing = await db.$count(productCertificates, eq(productCertificates.productId, id));
  if (existing >= MAX_CERTIFICATES) {
    return Response.json({ error: `Cada artículo admite hasta ${MAX_CERTIFICATES} certificados.` }, { status: 409 });
  }

  const created = await db.transaction(async (tx) => {
    const [row] = await tx.insert(productCertificates).values({ id: ulid(), productId: id, ...parsed.data }).returning();
    await recordAudit(tx, session.user, `Agregó ${certificateTypeLabel(parsed.data.type)} «${parsed.data.name}» a ${name}`, "products");
    return row;
  });
  return Response.json(created, { status: 201 });
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const { session, error } = await staffSession();
  if (error) return error;
  const { id } = await params;
  const certificateId = new URL(request.url).searchParams.get("certificateId");
  if (!certificateId) return Response.json({ error: "Falta el certificado" }, { status: 400 });

  const name = await productName(id);
  const removed = await db.transaction(async (tx) => {
    const [row] = await tx.delete(productCertificates)
      .where(and(eq(productCertificates.id, certificateId), eq(productCertificates.productId, id)))
      .returning();
    if (row) await recordAudit(tx, session.user, `Quitó el certificado «${row.name}» de ${name ?? "un artículo"}`, "products");
    return row;
  });
  if (!removed) return Response.json({ error: "Certificado no encontrado" }, { status: 404 });

  // El registro ya no se publica; si el borrado del archivo falla, queda huérfano pero inaccesible desde la tienda.
  try {
    await utapi.deleteFiles(removed.fileKey);
  } catch (cause) {
    logger.error({ certificateId, cause: cause instanceof Error ? cause.message : String(cause) }, "No se pudo borrar el archivo del certificado");
  }
  return Response.json({ ok: true });
}
