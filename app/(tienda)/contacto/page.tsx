import type { Metadata } from "next";
import { TopBar, Navbar, SiteFooter } from "@/components/home";
import {
  ContactBenefits,
  ContactForm,
  ContactInfo,
  ContactoHero,
  ContactBanner,
} from "@/components/contacto";

export const metadata: Metadata = {
  title: "Contacto | AlpaRed",
  description:
    "Contáctanos para consultas sobre ovinos, camélidos y todo nuestro catálogo.",
};

export default function ContactoPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf8f1] font-sans dark:bg-background">
      <TopBar />
      <Navbar />
      <main className="flex-1">
        <ContactoHero />
        <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-10 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.1fr_0.9fr] lg:gap-8">
          <div className="md:col-span-2 lg:col-span-1">
            <ContactForm />
          </div>
          <ContactInfo />
        </div>
        <ContactBenefits />
        <ContactBanner />
      </main>
      <SiteFooter />
    </div>
  );
}
