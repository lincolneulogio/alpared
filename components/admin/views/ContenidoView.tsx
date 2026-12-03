"use client";

import { useEffect, useState } from "react";
import { Check, ImageIcon, Megaphone, Star } from "lucide-react";

import {
  AdminCard,
  PrimaryButton,
  adminInput,
  type AdminBase,
} from "@/components/admin";
import type { SiteContent } from "@/components/admin/data";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { DEFAULT_SITE_CONTENT, type SiteHighlight, type SiteMilestone } from "@/lib/site/types";
import { useAdminSite } from "@/lib/site/use-site";
import { TestimoniosEditor } from "./TestimoniosEditor";

function formatHighlights(items: SiteHighlight[]): string {
  return items.map(({ title, subtitle }) => `${title} | ${subtitle}`).join("\n");
}

function parseHighlights(value: string, limit: number): SiteHighlight[] {
  return value
    .split(/\r?\n/)
    .map((line) => {
      const separator = line.indexOf("|");
      if (separator < 0) return null;
      const title = line.slice(0, separator).trim();
      const subtitle = line.slice(separator + 1).trim();
      return title && subtitle ? { title, subtitle } : null;
    })
    .filter((item): item is SiteHighlight => item !== null)
    .slice(0, limit);
}

function formatMilestones(items: SiteMilestone[]): string {
  return items.map(({ year, title, text }) => `${year} | ${title} | ${text}`).join("\n");
}

function parseMilestones(value: string, limit: number): SiteMilestone[] {
  return value
    .split(/\r?\n/)
    .map((line) => {
      const firstSeparator = line.indexOf("|");
      const secondSeparator = line.indexOf("|", firstSeparator + 1);
      if (firstSeparator < 0 || secondSeparator < 0) return null;
      const year = line.slice(0, firstSeparator).trim();
      const title = line.slice(firstSeparator + 1, secondSeparator).trim();
      const text = line.slice(secondSeparator + 1).trim();
      return year && title && text ? { year, title, text } : null;
    })
    .filter((item): item is SiteMilestone => item !== null)
    .slice(0, limit);
}

export function ContenidoView({ base }: { base: AdminBase }) {
  void base;
  const { content, availableProducts, saveContent, isLoading } = useAdminSite();
  const [form, setForm] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [heroStatsDraft, setHeroStatsDraft] = useState(formatHighlights(DEFAULT_SITE_CONTENT.heroStats));
  const [aboutFeaturesDraft, setAboutFeaturesDraft] = useState(formatHighlights(DEFAULT_SITE_CONTENT.aboutFeatures));
  const [aboutMilestonesDraft, setAboutMilestonesDraft] = useState(formatMilestones(DEFAULT_SITE_CONTENT.aboutMilestones));
  const [essenceCardsDraft, setEssenceCardsDraft] = useState(formatHighlights(DEFAULT_SITE_CONTENT.essenceCards));
  const [impactItemsDraft, setImpactItemsDraft] = useState(formatHighlights(DEFAULT_SITE_CONTENT.impactItems));
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<"inicio" | "institucional" | "contacto">("inicio");

  useEffect(() => {
    if (content) {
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
      setHeroStatsDraft(formatHighlights(content.heroStats));
      setAboutFeaturesDraft(formatHighlights(content.aboutFeatures));
      setAboutMilestonesDraft(formatMilestones(content.aboutMilestones));
      setEssenceCardsDraft(formatHighlights(content.essenceCards));
      setImpactItemsDraft(formatHighlights(content.impactItems));
    }
  }, [content]);

  const set = (k: keyof SiteContent, v: string) => setForm((p) => ({ ...p, [k]: v }));
  // Ignora destacados que ya no existen o se desactivaron: ocupaban cupo sin
  // verse y hacían que la API rechazara el guardado.
  const availableIds = new Set(availableProducts.map((product) => product.id));
  const liveFeaturedIds = (ids: string[]) => ids.filter((id) => availableIds.has(id));
  const featuredCount = liveFeaturedIds(form.featuredIds).length;
  const toggleFeatured = (id: string) => setForm((current) => {
    const live = liveFeaturedIds(current.featuredIds);
    return {
      ...current,
      featuredIds: live.includes(id)
        ? live.filter((featuredId) => featuredId !== id)
        : live.length < 4 ? [...live, id] : live,
    };
  });
  const featured = availableProducts.filter((product) => form.featuredIds.includes(product.id));

  // Guarda el formulario completo (incluye ediciones pendientes de otros campos),
  // porque al recibir la respuesta el formulario se recarga desde el servidor.
  const persist = async (next: SiteContent, message: string) => {
    setSaving(true);
    try {
      await saveContent({
        ...next,
        featuredIds: liveFeaturedIds(next.featuredIds),
        heroStats: parseHighlights(heroStatsDraft, 6),
        aboutFeatures: parseHighlights(aboutFeaturesDraft, 8),
        aboutMilestones: parseMilestones(aboutMilestonesDraft, 8),
        essenceCards: parseHighlights(essenceCardsDraft, 8),
        impactItems: parseHighlights(impactItemsDraft, 8),
      });
      toast.success(message);
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar el contenido");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await persist(form, "Contenido del sitio guardado")) {
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    }
  };

  return (
    <form onSubmit={save} className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-lg bg-white p-1 shadow-sm dark:border dark:border-[#304036] dark:bg-[#17211a]" role="tablist" aria-label="Secciones de contenido">
          {([["inicio", "Página de inicio"], ["institucional", "Institucional"], ["contacto", "Contacto y redes"]] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={cn("rounded-md px-4 py-1.5 text-[12.5px] font-bold transition-colors", tab === id ? "bg-primary text-white" : "text-[#66736a] dark:text-muted-foreground hover:text-primary dark:hover:text-[#78c895]")}
            >
              {label}
            </button>
          ))}
        </div>
        <button type="submit" disabled={isLoading || saving} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2 text-[12.5px] font-bold text-white hover:bg-primary-hover disabled:opacity-50">
          {saved ? <Check size={14} /> : null}
          {saved ? "¡Guardado!" : "Guardar cambios"}
        </button>
      </div>

      {tab === "inicio" ? (
        <div className="grid items-start gap-5 xl:grid-cols-[1fr_320px]">
          <AdminCard title="Hero y anuncio">
            <div className="space-y-3">
              <label className="block text-[12.5px] font-bold">
                Título principal
                <input value={form.heroTitle} onChange={(e) => set("heroTitle", e.target.value)} className={`${adminInput} mt-1.5 font-normal`} />
              </label>
              <label className="block text-[12.5px] font-bold">
                Subtítulo
                <textarea value={form.heroSubtitle} onChange={(e) => set("heroSubtitle", e.target.value)} rows={2} className={`${adminInput} mt-1.5 resize-none font-normal`} />
              </label>
              <label className="block text-[12.5px] font-bold">
                Imagen del Hero (ruta pública o URL HTTPS)
                <span className="relative mt-1.5 block">
                  <ImageIcon size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#66736a]" />
                  <input value={form.heroImage} onChange={(e) => set("heroImage", e.target.value)} className={`${adminInput} pl-9 font-normal`} />
                </span>
              </label>
              <label className="block text-[12.5px] font-bold">
                <span className="flex items-center gap-1.5"><Megaphone size={13} /> Anuncio destacado</span>
                <input value={form.announcement} onChange={(e) => set("announcement", e.target.value)} className={`${adminInput} mt-1.5 font-normal`} />
              </label>
              <label className="block text-[12.5px] font-bold">
                Beneficios bajo el hero (máximo 6)
                <span className="mt-1 block text-[11px] font-normal text-[#66736a]">Una línea por beneficio, formato: título | descripción</span>
                <textarea value={heroStatsDraft} onChange={(e) => setHeroStatsDraft(e.target.value)} rows={5} className={`${adminInput} mt-1.5 resize-y font-normal`} />
              </label>
            </div>
          </AdminCard>

          <AdminCard title="Destacados del inicio">
            <p className="text-[12px] text-[#66736a] dark:text-muted-foreground">Marca hasta 4 ejemplares o productos para el inicio.</p>
            <ul className="mt-3 space-y-2">
              {availableProducts.map((p) => {
                const on = form.featuredIds.includes(p.id);
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => toggleFeatured(p.id)}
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
            {!isLoading && availableProducts.length === 0 ? <p className="mt-2 text-[12px] text-[#66736a]">No hay artículos publicados disponibles.</p> : null}
            <p className="mt-2 text-[12px] font-bold">{featured.length}/4 seleccionados</p>
          </AdminCard>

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
      ) : null}

      {tab === "institucional" ? (
        <AdminCard title="Historia, misión y presentación">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-[12.5px] font-bold sm:col-span-2">
              Título de la sección institucional
              <input value={form.aboutTitle} onChange={(e) => set("aboutTitle", e.target.value)} className={`${adminInput} mt-1.5 font-normal`} />
            </label>
            <label className="block text-[12.5px] font-bold sm:col-span-2">
              Diferenciales institucionales (máximo 8)
              <span className="mt-1 block text-[11px] font-normal text-[#66736a]">Una línea por elemento, formato: título | descripción</span>
              <textarea value={aboutFeaturesDraft} onChange={(e) => setAboutFeaturesDraft(e.target.value)} rows={5} className={`${adminInput} mt-1.5 resize-y font-normal`} />
            </label>
            <label className="block text-[12.5px] font-bold sm:col-span-2">
              Hitos de la historia (máximo 8)
              <span className="mt-1 block text-[11px] font-normal text-[#66736a]">Una línea por hito, formato: año o etiqueta | título | descripción</span>
              <textarea value={aboutMilestonesDraft} onChange={(e) => setAboutMilestonesDraft(e.target.value)} rows={5} className={`${adminInput} mt-1.5 resize-y font-normal`} />
            </label>
            <label className="block text-[12.5px] font-bold sm:col-span-2">
              Historia de AlpaRed
              <textarea value={form.history} onChange={(e) => set("history", e.target.value)} rows={3} className={`${adminInput} mt-1.5 resize-none font-normal`} />
            </label>
            <label className="block text-[12.5px] font-bold sm:col-span-2">
              Misión y presentación
              <textarea value={form.mission} onChange={(e) => set("mission", e.target.value)} rows={2} className={`${adminInput} mt-1.5 resize-none font-normal`} />
            </label>
            <label className="block text-[12.5px] font-bold sm:col-span-2">
              Título de “Nuestra esencia”
              <input value={form.essenceTitle} onChange={(e) => set("essenceTitle", e.target.value)} className={`${adminInput} mt-1.5 font-normal`} />
            </label>
            <label className="block text-[12.5px] font-bold sm:col-span-2">
              Descripción de “Nuestra esencia”
              <textarea value={form.essenceDescription} onChange={(e) => set("essenceDescription", e.target.value)} rows={3} className={`${adminInput} mt-1.5 resize-y font-normal`} />
            </label>
            <label className="block text-[12.5px] font-bold sm:col-span-2">
              Tarjetas de “Nuestra esencia” (máximo 8)
              <span className="mt-1 block text-[11px] font-normal text-[#66736a]">Una línea por tarjeta, formato: título | descripción</span>
              <textarea value={essenceCardsDraft} onChange={(e) => setEssenceCardsDraft(e.target.value)} rows={5} className={`${adminInput} mt-1.5 resize-y font-normal`} />
            </label>
            <label className="block text-[12.5px] font-bold sm:col-span-2">
              Título de ubicación
              <input value={form.visitTitle} onChange={(e) => set("visitTitle", e.target.value)} className={`${adminInput} mt-1.5 font-normal`} />
            </label>
            <label className="block text-[12.5px] font-bold sm:col-span-2">
              Descripción de ubicación
              <textarea value={form.visitDescription} onChange={(e) => set("visitDescription", e.target.value)} rows={2} className={`${adminInput} mt-1.5 resize-y font-normal`} />
            </label>
            <label className="block text-[12.5px] font-bold sm:col-span-2">
              Etiqueta de compromisos
              <input value={form.impactSubtitle} onChange={(e) => set("impactSubtitle", e.target.value)} className={`${adminInput} mt-1.5 font-normal`} />
            </label>
            <label className="block text-[12.5px] font-bold sm:col-span-2">
              Título de compromisos
              <input value={form.impactTitle} onChange={(e) => set("impactTitle", e.target.value)} className={`${adminInput} mt-1.5 font-normal`} />
            </label>
            <label className="block text-[12.5px] font-bold sm:col-span-2">
              Compromisos (máximo 8)
              <span className="mt-1 block text-[11px] font-normal text-[#66736a]">Una línea por elemento, formato: título | descripción</span>
              <textarea value={impactItemsDraft} onChange={(e) => setImpactItemsDraft(e.target.value)} rows={5} className={`${adminInput} mt-1.5 resize-y font-normal`} />
            </label>
          </div>
        </AdminCard>
      ) : null}

      {tab === "contacto" ? (
        <AdminCard title="Datos de contacto y redes">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-[12.5px] font-bold">
              Correo empresarial
              <input value={form.contactEmail} onChange={(e) => set("contactEmail", e.target.value)} className={`${adminInput} mt-1.5 font-normal`} />
            </label>
            <label className="block text-[12.5px] font-bold">
              Teléfono
              <input value={form.contactPhone} onChange={(e) => set("contactPhone", e.target.value)} className={`${adminInput} mt-1.5 font-normal`} />
            </label>
            <label className="block text-[12.5px] font-bold sm:col-span-2">
              Horario de atención
              <input value={form.contactHours} onChange={(e) => set("contactHours", e.target.value)} className={`${adminInput} mt-1.5 font-normal`} />
            </label>
            {(["facebook", "instagram", "tiktok"] as const).map((k) => (
              <label key={k} className="block text-[12.5px] font-bold capitalize sm:col-span-2 sm:grid sm:grid-cols-[120px_1fr] sm:items-center sm:gap-3">
                {k}
                <input value={form[k]} onChange={(e) => set(k, e.target.value)} className={`${adminInput} font-normal`} />
              </label>
            ))}
          </div>
        </AdminCard>
      ) : null}

      <PrimaryButton type="submit" className="w-full sm:w-auto">
        {saved ? <Check size={15} /> : null}
        {saving ? "Guardando…" : saved ? "¡Contenido guardado!" : "Guardar todo el contenido"}
      </PrimaryButton>
    </form>
  );
}
