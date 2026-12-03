import { ulid } from "ulid";

import { db } from "@/lib/db";
import { userNotifications, userPrefs } from "@/lib/db/schema/account";

type AccountNotificationKind = "promociones" | "novedades" | "fundo" | "sistema";

export async function notifyUsersWithPreference({
  preference,
  type,
  title,
  text,
  href,
}: {
  preference: "promos" | "nuevos" | "fundo";
  type: AccountNotificationKind;
  title: string;
  text: string;
  href: string;
}): Promise<number> {
  const rows = await db
    .select({ userId: userPrefs.userId, prefs: userPrefs.prefs })
    .from(userPrefs);
  const recipients = rows.filter((row) => {
    const prefs = row.prefs as Record<string, boolean>;
    return prefs[preference] === true;
  });
  if (recipients.length === 0) return 0;

  await db.insert(userNotifications).values(recipients.map(({ userId }) => ({
    id: ulid(),
    userId,
    title,
    text,
    type,
    href,
  })));
  return recipients.length;
}
