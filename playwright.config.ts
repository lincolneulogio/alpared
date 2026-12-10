import { defineConfig, devices } from "@playwright/test";

/**
 * Pruebas E2E de humo: navegan la app real (con la base de `.env.local`).
 * Solo leen; no crean pedidos ni cuentas. Contra un despliegue:
 *   E2E_BASE_URL=https://preview.example.com pnpm test:e2e
 */
const PORT = 3100;
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: `pnpm dev --port ${PORT}`, url: baseURL, reuseExistingServer: !process.env.CI, timeout: 180_000 },
});
