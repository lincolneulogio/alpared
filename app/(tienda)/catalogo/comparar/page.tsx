import type { Metadata } from "next";
import { connection } from "next/server";
import { TopBar, Navbar, SiteFooter } from "@/components/home";
import { PageHero, TrustStrip } from "@/components/cart";
import { NewsletterCTA } from "@/components/catalog/NewsletterCTA";
import { ProductComparator } from "@/components/catalog/ProductComparator";
import { getActiveCatalogProducts } from "@/lib/catalog/queries";

export const metadata: Metadata = {
  title: "Comparador del catálogo | AlpaRed",
  description: "Compara dos artículos del catálogo lado a lado: precio, disponibilidad, pedido mínimo y especificaciones.",
};

type ComparePageProps = {
  searchParams: Promise<{ a?: string | string[]; b?: string | string[] }>;
};

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function ComparePage({ searchParams }: ComparePageProps) {
  await connection();
  const [products, params] = await Promise.all([getActiveCatalogProducts(), searchParams]);
  const idFor = (slug: string | undefined) => (slug ? products.find((p) => p.slug === slug)?.id ?? null : null);
  const initialIds: [string | null, string | null] = [idFor(first(params.a)), idFor(first(params.b))];

  return (
    <div className="flex min-h-screen flex-col bg-[#faf8f1] font-sans dark:bg-background">
      <TopBar />
      <Navbar />
      <main className="flex-1">
        <PageHero
          slot="Comparar"
          size="xl"
          crumbs={[{ label: "Inicio", href: "/" }, { label: "Catálogo", href: "/catalogo" }, { label: "Comparar" }]}
          title="Comparar artículos"
          subtitle="Elige dos artículos y revisa sus diferencias lado a lado antes de decidir."
        />
        <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
          <ProductComparator products={products} initialIds={initialIds} />
        </div>
        <TrustStrip />
        <NewsletterCTA />
      </main>
      <SiteFooter />
    </div>
  );
}
