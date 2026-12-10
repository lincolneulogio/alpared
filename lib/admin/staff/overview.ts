import { desc, gt } from "drizzle-orm";

import { db } from "@/lib/db";
import { session, staffInvitation, user } from "@/lib/db/schema/auth";

const ACTIVITY_FORMAT: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
};

export async function loadStaffOverview() {
  const now = new Date();
  const [staffUsers, recentSessions, invitations] = await Promise.all([
    db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        active: user.isActive,
        twoFactorEnabled: user.twoFactorEnabled,
      })
      .from(user)
      .orderBy(desc(user.createdAt)),
    db
      .select({ userId: session.userId, updatedAt: session.updatedAt })
      .from(session)
      .orderBy(desc(session.updatedAt)),
    db
      .select({
        id: staffInvitation.id,
        name: staffInvitation.name,
        email: staffInvitation.email,
        expiresAt: staffInvitation.expiresAt,
      })
      .from(staffInvitation)
      .where(gt(staffInvitation.expiresAt, now))
      .orderBy(desc(staffInvitation.createdAt)),
  ]);

  const lastActivityByUser = new Map<string, Date>();
  for (const item of recentSessions) {
    if (!lastActivityByUser.has(item.userId))
      lastActivityByUser.set(item.userId, item.updatedAt);
  }

  return {
    users: staffUsers.map((staffUser) => ({
      ...staffUser,
      lastActivity:
        lastActivityByUser.get(staffUser.id)?.toLocaleString("es-PE", ACTIVITY_FORMAT) ??
        "Sin actividad",
    })),
    invitations: invitations.map((invitation) => ({
      ...invitation,
      expiresAt: invitation.expiresAt.toISOString(),
    })),
  };
}
