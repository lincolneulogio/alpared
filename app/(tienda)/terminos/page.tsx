import { LegalPage } from "@/components/legal/LegalPage";
import { PublicLegalText } from "@/components/legal/PublicSiteContent";

export default function TerminosPage() {
  return (
    <LegalPage
      slot="Términos"
      crumbs={[{ label: "Inicio", href: "/" }, { label: "Términos y condiciones" }]}
      title="Términos y condiciones"
      subtitle="Condiciones de compra en la tienda en línea de AlpaRed."
    >
      <PublicLegalText field="terms" />
    </LegalPage>
  );
}
