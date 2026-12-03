import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { TopBar, Navbar, SiteFooter } from "@/components/home";
import { SchemaMarkupScript } from "@/components/common";
import { env } from "@/lib/env";
import { getActiveCatalogProductBySlug, getActiveCatalogProducts } from "@/lib/catalog/queries";
import { getProductReviewData } from "@/lib/catalog/reviews";
import {
  AssuranceSidebar,
  ProductGallery,
  ProductTabs,
  PurchasePanel,
  RelatedProducts,
  getCategoryHref,
} from "@/components/product-detail";

interface PageProps {
  params: Promise<{ slug: string }>;
}


export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const product = await getActiveCatalogProductBySlug(slug);
  if (!product) return { title: "Artículo no encontrado | AlpaRed" };
  const url = `${env.NEXT_PUBLIC_APP_URL}/catalogo/${product.slug}`;
  const imageUrl = product.imageSrc.startsWith("http")
    ? product.imageSrc
    : `${env.NEXT_PUBLIC_APP_URL}${product.imageSrc.startsWith("/") ? "" : "/"}${product.imageSrc}`;

  return {
    title: `${product.name} ${product.price} | AlpaRed`,
    description: product.description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: `${product.name} ${product.price} | AlpaRed`,
      description: product.description,
      url,
      images: [{ url: imageUrl, alt: product.name }],
    },
  };
}

export default async function ProductDetailPage({ params }: PageProps) {
  await connection();
  const { slug } = await params;
  const [product, products] = await Promise.all([
    getActiveCatalogProductBySlug(slug),
    getActiveCatalogProducts(),
  ]);
  if (!product) notFound();
  const reviewData = await getProductReviewData(product.id);
  const productWithRating = {
    ...product,
    averageRating: reviewData.averageRating,
    reviewCount: reviewData.reviewCount,
  };

  const productUrl = `${env.NEXT_PUBLIC_APP_URL}/catalogo/${product.slug}`;
  const gallery = product.imageGallery && product.imageGallery.length > 0 ? product.imageGallery : [product.imageSrc];
  const images = gallery.map((src) =>
    src.startsWith("http") ? src : `${env.NEXT_PUBLIC_APP_URL}${src.startsWith("/") ? "" : "/"}${src}`
  );

  const isAvailable = (product.stock ?? 0) > 0 || product.availability === "bajo-pedido";

  const productSchemaData = {
    name: product.name,
    description: product.description,
    image: images,
    sku: product.variants?.[0]?.sku || product.slug,
    priceValue: product.priceValue,
    priceCurrency: "PEN",
    availability: isAvailable ? ("InStock" as const) : ("OutOfStock" as const),
    url: productUrl,
    brand: "AlpaRed",
    seller: {
      name: "AlpaRed",
    },
    ...(reviewData.reviewCount > 0 && reviewData.averageRating !== null
      ? {
          aggregateRating: {
            ratingValue: reviewData.averageRating,
            reviewCount: reviewData.reviewCount,
          },
        }
      : {}),
  };

  return (
    <div className="flex min-h-screen flex-col bg-white font-sans dark:bg-background">
      <SchemaMarkupScript product={productSchemaData} />
      <TopBar />
      <Navbar />

      {/* Cinta de breadcrumb */}
      <div className="relative bg-[#164b2d] dark:bg-[#10291c]" aria-label="Ubicación en el catálogo">
        <nav aria-label="Miga de pan" className="relative mx-auto flex w-full max-w-7xl items-center gap-1.5 overflow-x-auto px-4 py-3 text-[12.5px] font-medium whitespace-nowrap [scrollbar-width:none] sm:px-6 [&::-webkit-scrollbar]:hidden">
          <Link href="/" className="shrink-0 text-white/80 hover:text-accent">
            Inicio
          </Link>
          <ChevronRight size={13} className="shrink-0 text-accent" />
          <Link href="/catalogo" className="shrink-0 text-white/80 hover:text-accent">
            Catálogo
          </Link>
          <ChevronRight size={13} className="shrink-0 text-accent" />
          <Link href={getCategoryHref(product.category)} className="hidden shrink-0 text-white/80 hover:text-accent sm:inline">
            {product.categoryLabel}
          </Link>
          <ChevronRight size={13} className="hidden shrink-0 text-accent sm:block" />
          <span aria-current="page" className="max-w-[45vw] min-w-0 truncate text-white sm:max-w-none">
            {product.name}
          </span>
        </nav>
      </div>

      <main className="flex-1">
        <div className="mx-auto grid w-full max-w-7xl min-w-0 grid-cols-1 gap-8 overflow-clip px-4 py-8 sm:px-6 md:grid-cols-2 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_250px]">
          <ProductGallery product={productWithRating} />
          <PurchasePanel product={productWithRating} />
          <div className="md:col-span-2 lg:col-span-2 xl:col-span-1">
            <AssuranceSidebar />
          </div>
        </div>

        <div className="mx-auto w-full max-w-7xl min-w-0 overflow-clip px-4 sm:px-6">
          <ProductTabs product={productWithRating} productSlug={slug} initialReviews={reviewData.reviews} />
        </div>

        <RelatedProducts product={product} products={products} />
      </main>

      <SiteFooter />
    </div>
  );
}
