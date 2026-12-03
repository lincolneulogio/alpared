import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { TopBar, Navbar, SiteFooter } from "@/components/home";
import { CategoryLanding, NewsletterCTA } from "@/components/catalog";
import { CATALOG_LINES, CAMELIDOS_SLUGS } from "@/lib/catalog/lines";
import { getActiveCatalogCategoriesBySlugs, getActiveCatalogProductsByCategories } from "@/lib/catalog/queries";

const categorySlugs = [...CAMELIDOS_SLUGS];
const line = CATALOG_LINES.camelidos;

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const categories = await getActiveCatalogCategoriesBySlugs(categorySlugs);
  const title = categories.map((category) => category.name).join(" y ") || line.name;
  const description = categories.map((category) => category.description).filter(Boolean).join(" ") || line.description;
  return {
    title: `${title} | AlpaRed`,
    description,
  };
}

export default async function CamelidosPage() {
  await connection();
  const categories = await getActiveCatalogCategoriesBySlugs(categorySlugs);
  if (categories.length === 0) notFound();
  const products = await getActiveCatalogProductsByCategories(categorySlugs);

  return (
    <div className="flex min-h-screen flex-col bg-white font-sans dark:bg-background">
      <TopBar />
      <Navbar />
      <main className="flex-1">
        <CategoryLanding categories={categories} products={products} />
        <NewsletterCTA />
      </main>
      <SiteFooter />
    </div>
  );
}
