import type { Metadata } from "next";
import { connection } from "next/server";
import { TopBar, Navbar, SiteFooter } from "@/components/home";
import { getActiveCatalogProducts } from "@/lib/catalog/queries";
import { CatalogHero, CatalogView, NewsletterCTA } from "@/components/catalog";
import { getPublicSiteSnapshot } from "@/lib/site/queries";

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const snapshot = await getPublicSiteSnapshot();
  return {
    title: "Catálogo de ovinos y camélidos | AlpaRed",
    description: snapshot.content.heroSubtitle,
  };
}

export default async function CatalogoPage() {
  await connection();
  const [products, snapshot] = await Promise.all([getActiveCatalogProducts(), getPublicSiteSnapshot()]);
  const categories = snapshot.categories.map(({ slug, name }) => ({ slug, name }));

  return (
    <div className="flex min-h-screen flex-col bg-[#faf8f1] font-sans dark:bg-background">
      <TopBar />
      <Navbar />
      <main className="flex-1">
        <CatalogHero />
        <CatalogView products={products} categories={categories} />
        <NewsletterCTA />
      </main>
      <SiteFooter />
    </div>
  );
}
