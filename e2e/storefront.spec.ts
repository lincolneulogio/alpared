import { expect, test } from "@playwright/test";

/** Páginas públicas: cargan y declaran su propio título y URL canónica. */
const PAGES = [
  { path: "/", title: /AlpaRed \| Ovinos y camélidos/, canonical: "/" },
  { path: "/preguntas-frecuentes", title: /^Preguntas frecuentes \| AlpaRed$/, canonical: "/preguntas-frecuentes" },
  { path: "/privacidad", title: /^Política de privacidad \| AlpaRed$/, canonical: "/privacidad" },
  { path: "/terminos", title: /^Términos y condiciones \| AlpaRed$/, canonical: "/terminos" },
];

for (const { path, title, canonical } of PAGES) {
  test(`${path} tiene título y canónica propios`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(title);
    const href = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(new URL(href ?? "", page.url()).pathname).toBe(canonical);
  });
}

test("el catálogo carga con su título", async ({ page }) => {
  await page.goto("/catalogo");
  await expect(page).toHaveTitle(/Catálogo/);
  await expect(page.getByRole("main")).toBeVisible();
});

test("robots.txt excluye el área privada", async ({ request }) => {
  const body = await (await request.get("/robots.txt")).text();
  expect(body).toContain("Disallow: /mi-cuenta");
  expect(body).toContain("Disallow: /panel");
});
