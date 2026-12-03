import { HeroCrumbs } from "@/components/cart/PageHero";
import { HeroRule, HeroShell } from "@/components/common/HeroShell";
import { DEFAULT_SITE_IMAGE } from "@/lib/site/banner-slots";
import { catalogLineOf } from "@/lib/catalog/lines";
import type { StorefrontCategory } from "@/lib/site/types";
import { HeroCategoryPills } from "./CatalogHero";
import type { CatalogProduct } from "./data";
import { CatalogView } from "./CatalogView";

export function CategoryLanding({
  categories,
  products,
}: {
  categories: StorefrontCategory[];
  products: CatalogProduct[];
}) {
  const title = categories.map((category) => category.name).join(" y ");
  const description = categories
    .map((category) => category.description?.trim() || catalogLineOf(category.slug)?.description)
    .filter((value): value is string => Boolean(value))
    .join(" ");
  const image = categories[0]?.imageSrc ?? DEFAULT_SITE_IMAGE;

  return (
    <>
      <HeroShell image={image} alt={title} label={title}>
        <HeroCrumbs crumbs={[{ label: "Inicio", href: "/" }, { label: "Catálogo", href: "/catalogo" }, { label: title }]} />
        <h1 className="max-w-[640px] font-heading text-[30px] leading-[1.08] font-bold text-balance text-white sm:text-[44px] lg:text-[48px]">{title}</h1>
        <HeroRule />
        {description ? <p className="mt-5 max-w-[560px] text-[14px] leading-relaxed text-white/85 sm:text-[15px]">{description}</p> : null}
        <HeroCategoryPills categories={categories} prefix="Ver " />
      </HeroShell>
      <CatalogView products={products} categories={categories} />
    </>
  );
}
