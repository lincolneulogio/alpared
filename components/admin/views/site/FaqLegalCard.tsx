import { useEffect, useState } from "react";

import { AdminCard, PrimaryButton } from "@/components/admin";
import type { SiteContent } from "@/components/admin/data";
import { DEFAULT_SITE_CONTENT } from "@/lib/site/types";
import { TextAreaField } from "@/components/admin/ui/fields";
import { useSavedFlash } from "../system/useSavedFlash";
import { useToastAction } from "../system/useToastAction";

type Props = {
  content: SiteContent | undefined;
  isLoading: boolean;
  onSave: (content: SiteContent) => Promise<unknown>;
};

export function FaqLegalCard({ content, isLoading, onSave }: Props): React.JSX.Element {
  const [terms, setTerms] = useState(DEFAULT_SITE_CONTENT.terms);
  const [privacy, setPrivacy] = useState(DEFAULT_SITE_CONTENT.privacy);
  const [shipping, setShipping] = useState(DEFAULT_SITE_CONTENT.shippingInfo);
  const { saved, flash } = useSavedFlash(2000);
  const { busy: saving, run } = useToastAction();

  useEffect(() => {
    if (!content) return;
    setTerms(content.terms);
    setPrivacy(content.privacy);
    setShipping(content.shippingInfo);
  }, [content]);

  const save = async () => {
    if (!content) return;
    const ok = await run(
      () => onSave({ ...content, terms, privacy, shippingInfo: shipping }),
      "Textos legales y de envío guardados",
      "No se pudieron guardar los textos",
    );
    if (ok) flash();
  };

  return (
    <AdminCard
      title="Textos legales y de envíos"
      action={
        <PrimaryButton className="px-4 py-2 text-[12px]" onClick={() => void save()} disabled={isLoading || saving || !content}>
          {saving ? "Guardando…" : saved ? "¡Guardado!" : "Guardar textos"}
        </PrimaryButton>
      }
    >
      <div className="grid gap-3">
        {([
          ["Términos y condiciones", terms, setTerms],
          ["Política de privacidad", privacy, setPrivacy],
          ["Información de envíos", shipping, setShipping],
        ] as const).map(([label, value, set]) => (
          <TextAreaField key={label} label={label} value={value} onChange={(e) => set(e.target.value)} rows={4} className="resize-y leading-relaxed" />
        ))}
      </div>
    </AdminCard>
  );
}
