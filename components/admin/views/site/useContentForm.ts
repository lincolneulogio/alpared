import { useEffect, useState } from "react";

import type { SiteContent } from "@/components/admin/data";
import { DEFAULT_SITE_CONTENT } from "@/lib/site/types";
import { useAdminSite } from "@/lib/site/use-site";
import { useSavedFlash } from "../system/useSavedFlash";
import { useToastAction } from "../system/useToastAction";
import { draftsFromContent, parseDrafts, type ContentDrafts } from "./contentParsing";

/** Estado del formulario de contenido del sitio: campos, borradores de texto y guardado. */
export function useContentForm() {
  const { content, availableProducts, saveContent, isLoading } = useAdminSite();
  const [form, setForm] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [drafts, setDrafts] = useState<ContentDrafts>(() => draftsFromContent(DEFAULT_SITE_CONTENT));
  const { saved, flash } = useSavedFlash();
  const { busy: saving, run } = useToastAction();

  useEffect(() => {
    if (!content) return;
    setForm({
      ...content,
      testimonials: content.testimonials.map((t) => ({
        ...t,
        role: t.role ?? "",
        companyName: t.companyName ?? "",
        companyLogo: t.companyLogo ?? "",
        country: t.country ?? "",
        active: t.active !== false,
      })),
    });
    setDrafts(draftsFromContent(content));
  }, [content]);

  const set = (key: keyof SiteContent, value: string) => setForm((current) => ({ ...current, [key]: value }));
  const setDraft = (key: keyof ContentDrafts, value: string) => setDrafts((current) => ({ ...current, [key]: value }));

  // Ignora destacados que ya no existen o se desactivaron: ocupaban cupo sin
  // verse y hacían que la API rechazara el guardado.
  const availableIds = new Set(availableProducts.map((product) => product.id));
  const liveFeaturedIds = (ids: string[]) => ids.filter((id) => availableIds.has(id));
  const toggleFeatured = (id: string) => setForm((current) => {
    const live = liveFeaturedIds(current.featuredIds);
    return {
      ...current,
      featuredIds: live.includes(id)
        ? live.filter((featuredId) => featuredId !== id)
        : live.length < 4 ? [...live, id] : live,
    };
  });

  // Guarda el formulario completo (incluye ediciones pendientes de otros campos),
  // porque al recibir la respuesta el formulario se recarga desde el servidor.
  const persist = (next: SiteContent, message: string) => run(
    () => saveContent({ ...next, featuredIds: liveFeaturedIds(next.featuredIds), ...parseDrafts(drafts) }),
    message,
    "No se pudo guardar el contenido",
  );

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (await persist(form, "Contenido del sitio guardado")) flash();
  };

  return {
    form, setForm, set, drafts, setDraft, availableProducts, isLoading, saving, saved, save, persist,
    featuredCount: liveFeaturedIds(form.featuredIds).length,
    toggleFeatured,
  };
}
