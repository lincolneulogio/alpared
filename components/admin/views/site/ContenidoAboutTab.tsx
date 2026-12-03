import { AdminCard } from "@/components/admin";
import { TextAreaField, TextField } from "@/components/admin/ui/fields";
import type { ContentDrafts } from "./contentParsing";
import type { useContentForm } from "./useContentForm";

type Form = ReturnType<typeof useContentForm>;

const WIDE = "sm:col-span-2";

function DraftField({ state, name, label, hint }: { state: Form; name: keyof ContentDrafts; label: string; hint: string }): React.JSX.Element {
  return (
    <TextAreaField
      labelClassName={WIDE}
      label={label}
      hint={hint}
      value={state.drafts[name]}
      onChange={(e) => state.setDraft(name, e.target.value)}
      rows={5}
      className="resize-y"
    />
  );
}

export function ContenidoAboutTab({ state }: { state: Form }): React.JSX.Element {
  const { form, set } = state;
  return (
    <AdminCard title="Historia, misión y presentación">
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField labelClassName={WIDE} label="Título de la sección institucional" value={form.aboutTitle} onChange={(e) => set("aboutTitle", e.target.value)} />
        <DraftField state={state} name="aboutFeatures" label="Diferenciales institucionales (máximo 8)" hint="Una línea por elemento, formato: título | descripción" />
        <DraftField state={state} name="aboutMilestones" label="Hitos de la historia (máximo 8)" hint="Una línea por hito, formato: año o etiqueta | título | descripción" />
        <TextAreaField labelClassName={WIDE} label="Historia de AlpaRed" value={form.history} onChange={(e) => set("history", e.target.value)} rows={3} className="resize-none" />
        <TextAreaField labelClassName={WIDE} label="Misión y presentación" value={form.mission} onChange={(e) => set("mission", e.target.value)} rows={2} className="resize-none" />
        <TextField labelClassName={WIDE} label="Título de “Nuestra esencia”" value={form.essenceTitle} onChange={(e) => set("essenceTitle", e.target.value)} />
        <TextAreaField labelClassName={WIDE} label="Descripción de “Nuestra esencia”" value={form.essenceDescription} onChange={(e) => set("essenceDescription", e.target.value)} rows={3} className="resize-y" />
        <DraftField state={state} name="essenceCards" label="Tarjetas de “Nuestra esencia” (máximo 8)" hint="Una línea por tarjeta, formato: título | descripción" />
        <TextField labelClassName={WIDE} label="Título de ubicación" value={form.visitTitle} onChange={(e) => set("visitTitle", e.target.value)} />
        <TextAreaField labelClassName={WIDE} label="Descripción de ubicación" value={form.visitDescription} onChange={(e) => set("visitDescription", e.target.value)} rows={2} className="resize-y" />
        <TextField labelClassName={WIDE} label="Etiqueta de compromisos" value={form.impactSubtitle} onChange={(e) => set("impactSubtitle", e.target.value)} />
        <TextField labelClassName={WIDE} label="Título de compromisos" value={form.impactTitle} onChange={(e) => set("impactTitle", e.target.value)} />
        <DraftField state={state} name="impactItems" label="Compromisos (máximo 8)" hint="Una línea por elemento, formato: título | descripción" />
      </div>
    </AdminCard>
  );
}
