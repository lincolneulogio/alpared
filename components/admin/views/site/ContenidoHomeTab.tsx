import { ImageIcon, Megaphone, Star } from "lucide-react";

import { AdminCard, adminInput } from "@/components/admin";
import type { SiteContent } from "@/components/admin/data";
import { cn } from "@/lib/utils";
import { Field, TextAreaField, TextField } from "@/components/admin/ui/fields";
import { TestimoniosEditor } from "../TestimoniosEditor";
import type { useContentForm } from "./useContentForm";

type Form = ReturnType<typeof useContentForm>;
type Product = { id: string; name: string };

function FeaturedCard({ products, form, featuredCount, isLoading, onToggle }: {
  products: Product[];
  form: SiteContent;
  featuredCount: number;
  isLoading: boolean;
  onToggle: (id: string) => void;
}): React.JSX.Element {
  const selected = products.filter((product) => form.featuredIds.includes(product.id));
  return (
    <AdminCard title="Destacados del inicio">
      <p className="text-[12px] text-[#66736a] dark:text-muted-foreground">Marca hasta 4 ejemplares o productos para el inicio.</p>
      <ul className="mt-3 space-y-2">
        {products.map((p) => {
          const on = form.featuredIds.includes(p.id);
          return (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => onToggle(p.id)}
                aria-pressed={on}
                disabled={!on && featuredCount >= 4}
                className={cn("flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-[12.5px] font-semibold disabled:cursor-not-allowed disabled:opacity-50", on ? "border-accent bg-accent/10" : "border-[#e5e8e3] hover:border-accent dark:border-[#304036] dark:hover:border-accent")}
              >
                <span className="truncate">{p.name}</span>
                <Star size={14} className={on ? "text-accent" : "text-[#c9cfcb]"} fill={on ? "currentColor" : "none"} />
              </button>
            </li>
          );
        })}
      </ul>
      {isLoading ? <p className="mt-2 text-[12px] text-[#66736a]">Cargando catálogo…</p> : null}
      {!isLoading && products.length === 0 ? <p className="mt-2 text-[12px] text-[#66736a]">No hay artículos publicados disponibles.</p> : null}
      <p className="mt-2 text-[12px] font-bold">{selected.length}/4 seleccionados</p>
    </AdminCard>
  );
}

export function ContenidoHomeTab({ state }: { state: Form }): React.JSX.Element {
  const { availableProducts, form, set, drafts, setDraft, setForm, isLoading, saving, persist, featuredCount, toggleFeatured } = state;
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[1fr_320px]">
      <AdminCard title="Hero y anuncio">
        <div className="space-y-3">
          <TextField label="Título principal" value={form.heroTitle} onChange={(e) => set("heroTitle", e.target.value)} />
          <TextAreaField label="Subtítulo" value={form.heroSubtitle} onChange={(e) => set("heroSubtitle", e.target.value)} rows={2} className="resize-none" />
          <Field label="Imagen del Hero (ruta pública o URL HTTPS)">
            <span className="relative mt-1.5 block">
              <ImageIcon size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#66736a]" />
              <input value={form.heroImage} onChange={(e) => set("heroImage", e.target.value)} className={`${adminInput} pl-9`} />
            </span>
          </Field>
          <TextField label={<span className="flex items-center gap-1.5"><Megaphone size={13} /> Anuncio destacado</span>} value={form.announcement} onChange={(e) => set("announcement", e.target.value)} />
          <TextAreaField
            label="Beneficios bajo el hero (máximo 6)"
            hint="Una línea por beneficio, formato: título | descripción"
            value={drafts.heroStats}
            onChange={(e) => setDraft("heroStats", e.target.value)}
            rows={5}
            className="resize-y"
          />
        </div>
      </AdminCard>

      <FeaturedCard products={availableProducts} form={form} featuredCount={featuredCount} isLoading={isLoading} onToggle={toggleFeatured} />

      <div className="xl:col-span-2">
        <TestimoniosEditor
          headings={{ eyebrow: form.testimonialsEyebrow, title: form.testimonialsTitle, subtitle: form.testimonialsSubtitle }}
          onHeadingsChange={(patch) => setForm((current) => ({
            ...current,
            ...(patch.eyebrow !== undefined ? { testimonialsEyebrow: patch.eyebrow } : {}),
            ...(patch.title !== undefined ? { testimonialsTitle: patch.title } : {}),
            ...(patch.subtitle !== undefined ? { testimonialsSubtitle: patch.subtitle } : {}),
          }))}
          testimonials={form.testimonials}
          onPersist={(testimonials, message) => persist({ ...form, testimonials }, message)}
          busy={saving || isLoading}
        />
      </div>
    </div>
  );
}
