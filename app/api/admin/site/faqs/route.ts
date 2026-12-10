import { asc, eq, max } from "drizzle-orm";
import { ulid } from "ulid";
import { z } from "zod";

import { requireSiteStaff } from "@/lib/admin/server-auth";
import { db } from "@/lib/db";
import { siteFaqs } from "@/lib/db/schema/site";
import { onlyProvided } from "@/lib/validations/partial-update";
import { invalidInput } from "@/lib/validations/errors";

const faqInput = z.object({
  question: z.string().trim().min(1).max(300),
  answer: z.string().trim().min(1).max(5000),
  active: z.boolean().default(true),
}).strict();

const READ_ACCESS = { permission: ["site.faq.view", "site.faq.update"] } as const;
const WRITE_ACCESS = { permission: "site.faq.update" } as const;

export async function GET() {
  const error = await requireSiteStaff(READ_ACCESS);
  if (error) return error;
  const rows = await db.select().from(siteFaqs).orderBy(asc(siteFaqs.sortOrder), asc(siteFaqs.id));
  return Response.json(rows.map(({ id, question, answer, active }) => ({ id, question, answer, active })), { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const error = await requireSiteStaff(WRITE_ACCESS);
  if (error) return error;
  const parsed = faqInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidInput(parsed.error);

  const [last] = await db.select({ maxOrder: max(siteFaqs.sortOrder) }).from(siteFaqs);
  const [faq] = await db.insert(siteFaqs).values({
    id: ulid(),
    ...parsed.data,
    sortOrder: (last?.maxOrder ?? 0) + 1,
  }).returning();
  return Response.json({ id: faq.id, question: faq.question, answer: faq.answer, active: faq.active }, { status: 201 });
}

export async function PATCH(request: Request) {
  const error = await requireSiteStaff(WRITE_ACCESS);
  if (error) return error;
  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id.trim() : "";
  // El panel envía la pregunta completa (id y sortOrder incluidos); solo se
  // validan los campos editables porque el esquema es estricto.
  const { id: _id, sortOrder: _sortOrder, ...input } = body && typeof body === "object" ? body : {};
  const parsed = faqInput.partial().safeParse(input);
  const provided = parsed.success ? onlyProvided(parsed.data, input) : {};
  if (!id || !parsed.success || Object.keys(provided).length === 0) {
    return Response.json(
      { error: "Actualización de pregunta inválida", details: parsed.success ? undefined : parsed.error.flatten() },
      { status: 400 },
    );
  }
  const [faq] = await db.update(siteFaqs).set(provided).where(eq(siteFaqs.id, id)).returning();
  if (!faq) return Response.json({ error: "Pregunta no encontrada" }, { status: 404 });
  return Response.json({ id: faq.id, question: faq.question, answer: faq.answer, active: faq.active });
}

export async function DELETE(request: Request) {
  const error = await requireSiteStaff(WRITE_ACCESS);
  if (error) return error;
  const body = await request.json().catch(() => null);
  if (typeof body?.id !== "string" || !body.id.trim()) return Response.json({ error: "Falta el identificador" }, { status: 400 });
  const [deleted] = await db.delete(siteFaqs).where(eq(siteFaqs.id, body.id.trim())).returning({ id: siteFaqs.id });
  return deleted ? Response.json({ ok: true }) : Response.json({ error: "Pregunta no encontrada" }, { status: 404 });
}
