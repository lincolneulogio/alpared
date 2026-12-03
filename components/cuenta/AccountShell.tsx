import type { ReactNode } from "react";
import { TopBar, Navbar, SiteFooter } from "@/components/home";
import { PageHero, type Crumb } from "@/components/cart";
import { NewsletterCTA } from "@/components/catalog/NewsletterCTA";
import { AccountSidebar } from "./AccountSidebar";

/** Layout de Mi cuenta: hero + sidebar + contenido + newsletter + footer. */
export function AccountShell({
  crumbs,
  title,
  subtitle,
  children,
}: {
  crumbs: Crumb[];
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf8f1] font-sans dark:bg-background">
      <TopBar />
      <Navbar />
      <main className="flex-1">
        <PageHero crumbs={crumbs} title={title} subtitle={subtitle} slot="Mi cuenta" />
        <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[250px_1fr]">
          <AccountSidebar />
          <div className="min-w-0">{children}</div>
        </div>
        <NewsletterCTA />
      </main>
      <SiteFooter />
    </div>
  );
}
