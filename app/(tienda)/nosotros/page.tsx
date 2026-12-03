import type { Metadata } from "next";
import { TopBar, Navbar, SiteFooter } from "@/components/home";
import { NosotrosHero, NuestraEsencia, QuienesSomos, VisitanosBanner } from "@/components/nosotros";
import { CoberturaNacional } from "@/components/mapa/CoberturaNacional";

export const metadata: Metadata = {
  title: "Nosotros | AlpaRed",
  description:
    "AlpaRed es una comercializadora en línea de ovinos y camélidos que trabaja con proveedores seleccionados de los Andes.",
};

export default function NosotrosPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white font-sans dark:bg-background">
      <TopBar />
      <Navbar />
      <main className="flex-1">
        <NosotrosHero />
        <QuienesSomos />
        <NuestraEsencia />
        <CoberturaNacional />
        <VisitanosBanner />
      </main>
      <SiteFooter />
    </div>
  );
}
