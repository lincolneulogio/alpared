import type { ReactNode } from "react";
import { TopBar, Navbar, SiteFooter } from "@/components/home";
import { PageHero } from "@/components/cart";
import type { BannerSlotId } from "@/lib/site/banner-slots";
import { NewsletterCTA } from "@/components/catalog/NewsletterCTA";

/** Página legal simple: hero + contenido + newsletter + footer. */
export function LegalPage({ crumbs, title, subtitle, slot, children }: { crumbs: { label: string; href?: string }[]; title: string; subtitle: string; slot: BannerSlotId; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf8f1] font-sans dark:bg-background">
      <TopBar />
      <Navbar />
      <main className="flex-1">
        <PageHero crumbs={crumbs} title={title} subtitle={subtitle} slot={slot} />
        <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
          <article className="rounded-xl bg-white p-6 text-[13.5px] leading-relaxed text-[#475467] shadow-[0_1px_8px_rgba(0,0,0,0.08)] sm:p-8 dark:bg-card dark:text-[#a4b0a7] dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]">
            {children}
          </article>
        </div>
        <NewsletterCTA />
      </main>
      <SiteFooter />
    </div>
  );
}

export function LegalH({ children }: { children: ReactNode }) {
  return <h2 className="mt-6 mb-2 font-heading text-[17px] font-bold text-[#17251c] first:mt-0 dark:text-[#e8efe9]">{children}</h2>;
}

export function LegalP({ children }: { children: ReactNode }) {
  return <p className="mb-3">{children}</p>;
}

export function LegalList({ items }: { items: string[] }) {
  return (
    <ul className="mb-3 list-disc space-y-1.5 pl-5">
      {items.map((i) => (
        <li key={i}>{i}</li>
      ))}
    </ul>
  );
}
