import { describe, expect, it } from "vitest";

import { backupCodeSchema, manualEntrySecret, totpCodeSchema, twoFactorErrorMessage } from "./two-factor";

describe("totpCodeSchema", () => {
  it("accepts six digits and strips spaces", () => {
    expect(totpCodeSchema.parse("123 456")).toBe("123456");
  });

  it("rejects codes with the wrong length or letters", () => {
    expect(totpCodeSchema.safeParse("12345").success).toBe(false);
    expect(totpCodeSchema.safeParse("12a456").success).toBe(false);
  });
});

describe("backupCodeSchema", () => {
  it("trims a backup code", () => {
    expect(backupCodeSchema.parse("  abcde-12345 ")).toBe("abcde-12345");
  });

  it("rejects an empty value", () => {
    expect(backupCodeSchema.safeParse("   ").success).toBe(false);
  });
});

describe("twoFactorErrorMessage", () => {
  it("translates known Better Auth codes", () => {
    expect(twoFactorErrorMessage({ code: "INVALID_CODE" }, "x")).toMatch(/no es correcto/);
    expect(twoFactorErrorMessage({ code: "ACCOUNT_TEMPORARILY_LOCKED" }, "x")).toMatch(/bloqueada/);
  });

  it("explains rate limiting and falls back otherwise", () => {
    expect(twoFactorErrorMessage({ status: 429 }, "x")).toMatch(/Demasiados intentos/);
    expect(twoFactorErrorMessage({ code: "SOMETHING" }, "fallback")).toBe("fallback");
    expect(twoFactorErrorMessage(null, "fallback")).toBe("fallback");
  });
});

describe("manualEntrySecret", () => {
  it("extracts and groups the base32 secret", () => {
    expect(manualEntrySecret("otpauth://totp/AlpaRed:ana?secret=JBSWY3DPEHPK3PXP&issuer=AlpaRed")).toBe("JBSW Y3DP EHPK 3PXP");
  });

  it("returns null for malformed URIs", () => {
    expect(manualEntrySecret("not a uri")).toBeNull();
    expect(manualEntrySecret("otpauth://totp/AlpaRed:ana")).toBeNull();
  });
});
