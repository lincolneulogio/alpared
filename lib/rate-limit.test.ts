import { describe, expect, it, vi } from "vitest";

/** Límite de peticiones contra Postgres real (PGlite): contador compartido y atómico. */
vi.mock("@/lib/env", async () => ({ env: (await import("@/lib/testing/integration-env")).TEST_ENV }));
vi.mock("@/lib/db", async () => ({ db: await (await import("@/lib/testing/integration-db")).createIntegrationDb() }));
vi.mock("@/lib/logger", () => ({ logger: { warn: vi.fn() } }));

const { db } = await import("@/lib/db");
const { rateLimitBuckets } = await import("@/lib/db/schema/rate-limit");
const { consumeRateLimit, enforceRateLimit, rateLimitDecision } = await import("@/lib/rate-limit");

const rule = { name: "test", limit: 3, windowMs: 60_000 };
const request = (ip: string) => new Request("http://localhost/api/contact", { method: "POST", headers: { "x-forwarded-for": `${ip}, 10.0.0.1` } });

describe("rateLimitDecision", () => {
  it("permite hasta el límite y calcula el Retry-After", () => {
    const resetAt = new Date(10_000);
    expect(rateLimitDecision(rule, { count: 3, resetAt }, 0)).toEqual({ allowed: true, retryAfterSeconds: 10 });
    expect(rateLimitDecision(rule, { count: 4, resetAt }, 9_500)).toEqual({ allowed: false, retryAfterSeconds: 1 });
  });
});

describe("enforceRateLimit", () => {
  it("responde 429 con Retry-After al superar el límite de la IP", async () => {
    for (let attempt = 0; attempt < rule.limit; attempt += 1) {
      expect(await enforceRateLimit(request("203.0.113.7"), rule)).toBeNull();
    }
    const limited = await enforceRateLimit(request("203.0.113.7"), rule);
    expect(limited?.status).toBe(429);
    expect(Number(limited?.headers.get("Retry-After"))).toBeGreaterThan(0);
    // Otra IP tiene su propio contador.
    expect(await enforceRateLimit(request("198.51.100.2"), rule)).toBeNull();
  });

  it("no guarda la IP en claro", async () => {
    await enforceRateLimit(request("192.0.2.55"), rule);
    const keys = (await db.select({ key: rateLimitBuckets.key }).from(rateLimitBuckets)).map(({ key }) => key);
    expect(keys.some((key) => key.includes("192.0.2.55"))).toBe(false);
    expect(keys.every((key) => /^[a-f0-9]{64}$/.test(key))).toBe(true);
  });

  it("cuenta de forma atómica con peticiones concurrentes", async () => {
    const results = await Promise.all(Array.from({ length: 6 }, () => consumeRateLimit(rule, "concurrent")));
    expect(results.filter((result) => result.allowed)).toHaveLength(rule.limit);
  });

  it("reinicia la cuenta cuando vence la ventana", async () => {
    const shortRule = { name: "short", limit: 1, windowMs: 1 };
    expect((await consumeRateLimit(shortRule, "window")).allowed).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect((await consumeRateLimit(shortRule, "window")).allowed).toBe(true);
  });

  it("deja pasar la petición si el almacén falla", async () => {
    const failing = async () => {
      throw new Error("db caída");
    };
    expect(await enforceRateLimit(request("203.0.113.9"), rule, failing)).toBeNull();
  });
});
