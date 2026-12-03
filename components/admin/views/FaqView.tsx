"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Pencil, Plus, Trash2 } from "lucide-react";
import {
  AdminCard,
  AdminModal,
  AdminSwitch,
  GhostButton,
  PrimaryButton,
  adminInput,
  type AdminBase,
} from "@/components/admin";
import type { FaqItem } from "@/components/admin/data";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { DEFAULT_SITE_CONTENT } from "@/lib/site/types";
import { useAdminSite } from "@/lib/site/use-site";

export function FaqView({ base }: { base: AdminBase }) {
  void base;
  const { faqs = [], content, saveContent, saveFaq, removeFaq, isLoading, error } = useAdminSite();
  const [modal, setModal] = useState<null | { faq?: FaqItem }>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [terms, setTerms] = useState(DEFAULT_SITE_CONTENT.terms);
  const [privacy, setPrivacy] = useState(DEFAULT_SITE_CONTENT.privacy);
  const [shipping, setShipping] = useState(DEFAULT_SITE_CONTENT.shippingInfo);
  const [legalSaved, setLegalSaved] = useState(false);
  const [savingLegal, setSavingLegal] = useState(false);

  useEffect(() => {
    if (!content) return;
    setTerms(content.terms);
    setPrivacy(content.privacy);
    setShipping(content.shippingInfo);
  }, [content]);

  useEffect(() => {
    if (openId === null && faqs[0]) setOpenId(faqs[0].id);
  }, [faqs, openId]);

  const updateFaq = async (faq: FaqItem) => {
    try {
      await saveFaq(faq);
      toast.success("Pregunta guardada");
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar la pregunta");
      return false;
    }
  };

  const saveLegal = async () => {
    if (!content) return;
    setSavingLegal(true);
    try {
      await saveContent({ ...content, terms, privacy, shippingInfo: shipping });
      setLegalSaved(true);
      toast.success("Textos legales y de envío guardados");
      window.setTimeout(() => setLegalSaved(false), 2000);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudieron guardar los textos");
    } finally {
      setSavingLegal(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <PrimaryButton onClick={() => setModal({})} disabled={isLoading || Boolean(error)}>
          <Plus size={15} /> Nueva pregunta
        </PrimaryButton>
      </div>

      <AdminCard title={`Preguntas frecuentes (${faqs.length})`}>
        {isLoading ? <p className="py-3 text-sm text-[#66736a]">Cargando preguntas…</p> : null}
        {error ? <p role="alert" className="py-3 text-sm text-red-700">No se pudieron cargar las preguntas. Recarga el panel e inténtalo de nuevo.</p> : null}
        {!isLoading && !error && faqs.length === 0 ? <p className="py-3 text-sm text-[#66736a]">No hay preguntas guardadas todavía.</p> : null}
        <ul className="divide-y divide-[#eef0ec] dark:divide-border">
          {faqs.map((f) => {
            const open = openId === f.id;
            return (
              <li key={f.id} className={cn("py-1", !f.active && "opacity-60")}>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setOpenId(open ? null : f.id)}
                    aria-expanded={open}
                    className="flex min-w-0 flex-1 items-center justify-between gap-2 py-2 text-left"
                  >
                    <span className="truncate text-[13.5px] font-bold">{f.question}</span>
                    <ChevronDown size={15} className={cn("shrink-0 transition-transform", open && "rotate-180")} />
                  </button>
                  <AdminSwitch
                    checked={f.active}
                    onChange={() => void updateFaq({ ...f, active: !f.active })}
                    label={`Activar pregunta ${f.question}`}
                  />
                  <button
                    type="button"
                    onClick={() => setModal({ faq: f })}
                    aria-label={`Editar ${f.question}`}
                    className="rounded-md p-1.5 transition-colors hover:bg-[#f4f6f0] hover:text-primary dark:hover:bg-muted dark:hover:text-[#a6d7b2]"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeFaq(f.id).then(() => toast.success("Pregunta eliminada")).catch((error: unknown) => toast.error(error instanceof Error ? error.message : "No se pudo eliminar la pregunta"))}
                    aria-label={`Eliminar ${f.question}`}
                    className="rounded-md p-1.5 text-red-500 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                {open ? <p className="pb-3 pl-1 text-[12.5px] leading-relaxed text-[#475467] dark:text-gray-300">{f.answer}</p> : null}
              </li>
            );
          })}
        </ul>
      </AdminCard>

      <AdminCard
        title="Textos legales y de envíos"
        action={
          <PrimaryButton
            className="px-4 py-2 text-[12px]"
            onClick={() => void saveLegal()}
            disabled={isLoading || savingLegal || !content}
          >
            {savingLegal ? "Guardando…" : legalSaved ? "¡Guardado!" : "Guardar textos"}
          </PrimaryButton>
        }
      >
        <div className="grid gap-3">
          {([
            ["Términos y condiciones", terms, setTerms],
            ["Política de privacidad", privacy, setPrivacy],
            ["Información de envíos", shipping, setShipping],
          ] as const).map(([label, value, set]) => (
            <label key={label} className="block text-[12.5px] font-bold">
              {label}
              <textarea
                value={value}
                onChange={(e) => set(e.target.value)}
                rows={4}
                className={`${adminInput} mt-1.5 resize-y leading-relaxed`}
              />
            </label>
          ))}
        </div>
      </AdminCard>

      {modal ? (
        <FaqModal
          key={modal.faq?.id ?? "new"}
          initial={modal.faq}
          onClose={() => setModal(null)}
          onSave={async (faq) => {
            const saved = await updateFaq(faq);
            if (saved !== false) setModal(null);
          }}
        />
      ) : null}
    </div>
  );
}

function FaqModal({ initial, onClose, onSave }: { initial?: FaqItem; onClose: () => void; onSave: (f: FaqItem) => void | Promise<void> }) {
  const [question, setQuestion] = useState(initial?.question ?? "");
  const [answer, setAnswer] = useState(initial?.answer ?? "");
  const [active, setActive] = useState(initial?.active ?? true);

  return (
    <AdminModal title={initial ? "Editar pregunta" : "Nueva pregunta"} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void onSave({ id: initial?.id ?? `f-${Date.now()}`, question: question.trim() || "Sin título", answer, active, sortOrder: initial?.sortOrder ?? 0 });
        }}
        className="space-y-3"
      >
        <label className="block text-[12.5px] font-bold">
          Pregunta *
          <input required value={question} onChange={(e) => setQuestion(e.target.value)} className={`${adminInput} mt-1.5`} />
        </label>
        <label className="block text-[12.5px] font-bold">
          Respuesta *
          <textarea required value={answer} onChange={(e) => setAnswer(e.target.value)} rows={7} className={`${adminInput} mt-1.5 resize-y leading-relaxed`} />
        </label>
        <label className="flex items-center gap-2 text-[12.5px] font-bold">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="h-4 w-4 accent-[#164b2d] dark:accent-[#78c895]" />
          Visible en la web
        </label>
        <div className="grid grid-cols-2 gap-2">
          <GhostButton onClick={onClose}>Cancelar</GhostButton>
          <PrimaryButton type="submit">Guardar</PrimaryButton>
        </div>
      </form>
    </AdminModal>
  );
}
