import { LegalPage } from "@/components/legal/LegalPage";
import { PublicLegalText } from "@/components/legal/PublicSiteContent";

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
