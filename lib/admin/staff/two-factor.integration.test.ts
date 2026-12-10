import { beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";

const state = vi.hoisted(() => ({ userId: "" }));

vi.mock("@/lib/env", async () => ({ env: (await import("@/lib/testing/integration-env")).TEST_ENV }));
vi.mock("@/lib/db", async () => ({ db: await (await import("@/lib/testing/integration-db")).createIntegrationDb() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: async () => (state.userId ? { user: { id: state.userId }, session: {} } : null) } },
}));

const { db } = await import("@/lib/db");
const { session, twoFactor, user } = await import("@/lib/db/schema/auth");
const { auditLog } = await import("@/lib/db/schema/audit");
const { seedStaff } = await import("@/lib/testing/seed");
const { getSiteStaffSession, TWO_FACTOR_REQUIRED_ERROR } = await import("@/lib/admin/server-auth");
const { updateStaffMember } = await import("@/lib/admin/staff/members");

async function enrollTwoFactor(userId: string) {
  await db.update(user).set({ twoFactorEnabled: true }).where(eq(user.id, userId));
  await db.insert(twoFactor).values({ id: `tf-${userId}`, secret: "encrypted", backupCodes: "encrypted", userId });
}

beforeEach(() => {
  state.userId = "";
});

describe("verificación en dos pasos del personal", () => {
  it("bloquea las APIs del panel hasta que el personal active la 2FA", async () => {
    const staff = await seedStaff(db, { twoFactorEnabled: false });
    state.userId = staff.id;

    const denied = await getSiteStaffSession();
    expect(denied.error?.status).toBe(403);
    expect(await denied.error?.json()).toEqual({ error: TWO_FACTOR_REQUIRED_ERROR });

    await enrollTwoFactor(staff.id);
    expect((await getSiteStaffSession()).error).toBeNull();
  });

  it("el SUPERADMIN restablece la 2FA: borra el factor, cierra sesiones y lo audita", async () => {
    const actor = await seedStaff(db);
    const target = await seedStaff(db, { twoFactorEnabled: false });
    await enrollTwoFactor(target.id);
    await db.insert(session).values({ id: `s-${target.id}`, token: `t-${target.id}`, userId: target.id, expiresAt: new Date(Date.now() + 60_000), updatedAt: new Date() });

    const result = await updateStaffMember(actor, { id: target.id, resetTwoFactor: true });
    expect(result.status).toBe(200);

    const [account] = await db.select({ twoFactorEnabled: user.twoFactorEnabled }).from(user).where(eq(user.id, target.id));
    expect(account.twoFactorEnabled).toBe(false);
    expect(await db.select().from(twoFactor).where(eq(twoFactor.userId, target.id))).toHaveLength(0);
    expect(await db.select().from(session).where(eq(session.userId, target.id))).toHaveLength(0);
    const audits = await db.select({ action: auditLog.action }).from(auditLog).where(eq(auditLog.actorId, actor.id));
    expect(audits.map((entry) => entry.action)).toContain(`Restableció la verificación en dos pasos de ${target.name}`);
  });

  it("no toca nada si la cuenta no tenía 2FA", async () => {
    const actor = await seedStaff(db);
    const target = await seedStaff(db, { twoFactorEnabled: false });
    expect((await updateStaffMember(actor, { id: target.id, resetTwoFactor: true })).status).toBe(200);
    expect(await db.select().from(auditLog).where(eq(auditLog.actorId, actor.id))).toHaveLength(0);
  });
});
