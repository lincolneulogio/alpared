import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { PublicLegalText } from "@/components/legal/PublicSiteContent";

export const metadata: Metadata = {
  title: "Política de privacidad | AlpaRed",
  description: "Cómo AlpaRed recopila, usa y protege tus datos personales.",
  alternates: { canonical: "/privacidad" },
};

export default function PrivacidadPage() {
  return (
    <LegalPage
      slot="Privacidad"
      crumbs={[{ label: "Inicio", href: "/" }, { label: "Política de privacidad" }]}
      title="Política de privacidad"
      subtitle="Cómo cuidamos tus datos personales."
    >
      <PublicLegalText field="privacy" />
    </LegalPage>
  );
}
