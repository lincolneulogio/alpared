import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({ env: {} }));
const { isAuthorizedCronRequest } = await import("./cron-auth");

const secret = "s3cr3t-de-prueba-largo";
const request = (authorization?: string) => new Request("http://localhost/api/jobs/x", {
  method: "POST", headers: authorization ? { authorization } : {},
});

describe("isAuthorizedCronRequest", () => {
  it("acepta solo el secreto exacto", () => {
    expect(isAuthorizedCronRequest(request(`Bearer ${secret}`), secret)).toBe(true);
    expect(isAuthorizedCronRequest(request(`Bearer ${secret}x`), secret)).toBe(false);
    expect(isAuthorizedCronRequest(request(secret), secret)).toBe(false);
    expect(isAuthorizedCronRequest(request(), secret)).toBe(false);
  });

  it("rechaza todo si no hay secreto configurado", () => {
    expect(isAuthorizedCronRequest(request("Bearer "), undefined)).toBe(false);
    expect(isAuthorizedCronRequest(request("Bearer undefined"), undefined)).toBe(false);
  });
});
