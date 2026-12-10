import { count, eq } from "drizzle-orm";

import { requireSiteStaff } from "@/lib/admin/server-auth";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema/auth";

/** Total de clientes registrados, sin descargar el listado. */
export async function GET(): Promise<Response> {
  const error = await requireSiteStaff({ permission: "clients.view" });
  if (error) return error;

  const [row] = await db.select({ total: count() }).from(user).where(eq(user.role, "CUSTOMER"));
  return Response.json({ count: row?.total ?? 0 }, { headers: { "Cache-Control": "no-store" } });
}
