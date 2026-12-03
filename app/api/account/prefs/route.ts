import { eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/lib/db";
import { userPrefs } from "@/lib/db/schema/account";
import { requireCustomerSession } from "../auth";

const prefsInput = z.object({
  estado: z.boolean(),
  promos: z.boolean(),
  nuevos: z.boolean(),
  fundo: z.boolean(),
}).strict();

const DEFAULT_PREFS = {
  estado: true,
  promos: false,
  nuevos: false,
  fundo: false,
} as const;

export async function GET() {
  const { session, error } = await requireCustomerSession();
  if (error) return error;

  const [row] = await db
    .select()
    .from(userPrefs)
    .where(eq(userPrefs.userId, session.user.id))
    .limit(1);

  return Response.json({ ...DEFAULT_PREFS, ...(row?.prefs as Partial<typeof DEFAULT_PREFS> | undefined) });
}

export async function PUT(request: Request) {
  const { session, error } = await requireCustomerSession();
  if (error) return error;

  const parsed = prefsInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Datos inválidos" }, { status: 400 });
  }

  await db
    .insert(userPrefs)
    .values({ userId: session.user.id, prefs: parsed.data })
    .onConflictDoUpdate({ target: userPrefs.userId, set: { prefs: parsed.data } });

  return Response.json(parsed.data);
}
