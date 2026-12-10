import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { PublicFaqList } from "@/components/legal/PublicSiteContent";

export const metadata: Metadata = {
  title: "Preguntas frecuentes | AlpaRed",
  description: "Respuestas sobre pedidos, pagos en dos partes, envíos de animales vivos y documentación SENASA en AlpaRed.",
  alternates: { canonical: "/preguntas-frecuentes" },
};

export default function PreguntasPage() {
  return (
    <LegalPage
      slot="Preguntas frecuentes"
      crumbs={[{ label: "Inicio", href: "/" }, { label: "Preguntas frecuentes" }]}
      title="Preguntas frecuentes"
      subtitle="Resolvemos tus dudas más comunes."
    >
      <PublicFaqList />
    </LegalPage>
  );
}
