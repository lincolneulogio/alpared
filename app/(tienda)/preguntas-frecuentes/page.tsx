import { LegalPage } from "@/components/legal/LegalPage";
import { PublicFaqList } from "@/components/legal/PublicSiteContent";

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
