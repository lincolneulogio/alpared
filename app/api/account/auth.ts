import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema/auth";

/** Returns the session if user is authenticated as a CUSTOMER (or higher), or null. */
export async function getCustomerSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ? session : null;
}

/** Returns 401 or 403 JSON if the session is not a customer. */
export async function requireCustomerSession() {
  const session = await getCustomerSession();
  if (!session?.user) {
    return { session: null, error: Response.json({ error: "No autorizado" }, { status: 401 }) };
  }
  const [account] = await db.select({ role: user.role, isActive: user.isActive })
    .from(user).where(eq(user.id, session.user.id)).limit(1);
  if (!account?.isActive || account.role !== "CUSTOMER") {
    return { session: null, error: Response.json({ error: "Esta área es solo para clientes." }, { status: 403 }) };
  }
  return { session, error: null };
}
