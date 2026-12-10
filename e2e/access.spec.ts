import { expect, test } from "@playwright/test";

/** Sin sesión: las áreas privadas redirigen al login y la API del panel rechaza. */

for (const path of ["/mi-cuenta", "/mi-cuenta/pedidos", "/panel", "/panel/pedidos"]) {
  test(`${path} redirige al login sin sesión`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login(\?|$)/);
    expect(new URL(page.url()).searchParams.get("next")).toBe(path);
  });
}

const ADMIN_ENDPOINTS = [
  "/api/admin/orders",
  "/api/admin/orders?page=1&pageSize=20",
  "/api/admin/orders/summary",
  "/api/admin/orders/no-existe",
  "/api/admin/orders/no-existe/sourcing",
  "/api/admin/clients",
  "/api/admin/clients/count",
];

for (const endpoint of ADMIN_ENDPOINTS) {
  test(`GET ${endpoint} exige sesión del equipo`, async ({ request }) => {
    const response = await request.get(endpoint, { maxRedirects: 0 });
    expect(response.status()).toBe(401);
  });
}

test("cambiar el estado de un pedido exige sesión", async ({ request }) => {
  const response = await request.put("/api/admin/orders", { data: { id: "x", status: "entregado" } });
  expect(response.status()).toBe(401);
});
