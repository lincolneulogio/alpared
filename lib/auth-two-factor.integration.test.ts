import { createHmac } from "node:crypto";

import { describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";

vi.mock("@/lib/env", async () => ({ env: (await import("@/lib/testing/integration-env")).TEST_ENV }));
vi.mock("@/lib/db", async () => ({ db: await (await import("@/lib/testing/integration-db")).createIntegrationDb() }));
vi.mock("@/lib/email", () => ({ sendEmail: vi.fn(), createAuthEmailHtml: vi.fn(async () => "") }));

const { db } = await import("@/lib/db");
const { auth } = await import("@/lib/auth");
const { hashPassword } = await import("better-auth/crypto");
const { account, twoFactor, user } = await import("@/lib/db/schema/auth");
const { seedStaff } = await import("@/lib/testing/seed");

const PASSWORD = "Contrasena-Segura-2026";

/** RFC 6238 (SHA-1, 30 s, 6 dígitos), igual que una app autenticadora. */
function totp(base32Secret: string): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const char of base32Secret.replace(/=+$/, "").toUpperCase()) bits += alphabet.indexOf(char).toString(2).padStart(5, "0");
  const key = Buffer.from(bits.match(/.{8}/g)!.map((byte) => parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const digest = createHmac("sha1", key).update(counter).digest();
  const offset = digest[digest.length - 1] & 0xf;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

function cookieHeader(response: Headers): Headers {
  const cookies = response.getSetCookie().map((cookie) => cookie.split(";")[0]);
  return new Headers({ cookie: cookies.join("; ") });
}

async function seedStaffWithPassword() {
  const staff = await seedStaff(db, { twoFactorEnabled: false });
  const [{ email }] = await db.select({ email: user.email }).from(user).where(eq(user.id, staff.id));
  await db.insert(account).values({
    id: `acc-${staff.id}`,
    accountId: staff.id,
    providerId: "credential",
    userId: staff.id,
    password: await hashPassword(PASSWORD),
    updatedAt: new Date(),
  });
  return { ...staff, email };
}

describe("complemento twoFactor de Better Auth con el esquema de Drizzle", () => {
  it("activa TOTP, lo exige al volver a ingresar y acepta el código", async () => {
    const staff = await seedStaffWithPassword();
    const firstLogin = await auth.api.signInEmail({ body: { email: staff.email, password: PASSWORD }, returnHeaders: true });
    const headers = cookieHeader(firstLogin.headers);

    const enabled = await auth.api.enableTwoFactor({ body: { password: PASSWORD, method: "totp" }, headers });
    if (enabled.method !== "totp") throw new Error("expected TOTP setup");
    expect(enabled.backupCodes).toHaveLength(10);
    const secret = new URL(enabled.totpURI).searchParams.get("secret")!;

    await auth.api.verifyTOTP({ body: { code: totp(secret) }, headers });
    const [row] = await db.select({ twoFactorEnabled: user.twoFactorEnabled }).from(user).where(eq(user.id, staff.id));
    expect(row.twoFactorEnabled).toBe(true);
    const [stored] = await db.select().from(twoFactor).where(eq(twoFactor.userId, staff.id));
    expect(stored.secret).not.toBe(secret);

    const secondLogin = await auth.api.signInEmail({ body: { email: staff.email, password: PASSWORD }, returnHeaders: true });
    expect(secondLogin.response).toMatchObject({ twoFactorRedirect: true });

    const verified = await auth.api.verifyTOTP({ body: { code: totp(secret) }, headers: cookieHeader(secondLogin.headers), returnHeaders: true });
    expect(verified.response.token).toBeTruthy();
  });
});
