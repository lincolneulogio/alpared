import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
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
