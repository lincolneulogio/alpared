import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema/auth";
import type { UserRole } from "@/lib/store/session-store";

export async function requireSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  return session;
}

export async function requireRole(allowedRoles: UserRole[]) {
  const session = await requireSession();
  const role = session.user.role as UserRole;
  if (!allowedRoles.includes(role)) {
    redirect(role === "CUSTOMER" ? "/mi-cuenta" : "/panel");
  }
  return session;
}

export const TWO_FACTOR_SETUP_PATH = "/seguridad/dos-pasos";

/** Lee de la base (no de la caché de sesión) si la cuenta tiene activa la verificación en dos pasos. */
export async function hasTwoFactorEnabled(userId: string): Promise<boolean> {
  const [account] = await db
    .select({ twoFactorEnabled: user.twoFactorEnabled })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);
  return account?.twoFactorEnabled ?? false;
}

/** Personal con 2FA activa; si aún no la configuró, lo envía a la pantalla de activación. */
export async function requireStaffWithTwoFactor() {
  const session = await requireRole(["ADMIN", "SUPERADMIN"]);
  if (!(await hasTwoFactorEnabled(session.user.id))) redirect(TWO_FACTOR_SETUP_PATH);
  return session;
}
