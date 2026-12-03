"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";

import { AdminCard, PrimaryButton } from "@/components/admin";
import type { FaqItem } from "@/components/admin/data";
import { useAdminSite } from "@/lib/site/use-site";
import { FaqItemRow } from "./site/FaqItemRow";
import { FaqLegalCard } from "./site/FaqLegalCard";
import { FaqModal } from "./site/FaqModal";
import { useToastAction } from "./system/useToastAction";

export function FaqView(): React.JSX.Element {
  const { faqs = [], content, saveContent, saveFaq, removeFaq, isLoading, error } = useAdminSite();
  const [modal, setModal] = useState<null | { faq?: FaqItem }>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const { run } = useToastAction();

  useEffect(() => {
    if (openId === null && faqs[0]) setOpenId(faqs[0].id);
  }, [faqs, openId]);

  const updateFaq = (faq: FaqItem) => run(() => saveFaq(faq), "Pregunta guardada", "No se pudo guardar la pregunta");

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
          {faqs.map((f) => (
            <FaqItemRow
              key={f.id}
              faq={f}
              open={openId === f.id}
              onToggleOpen={() => setOpenId(openId === f.id ? null : f.id)}
              onToggleActive={() => void updateFaq({ ...f, active: !f.active })}
              onEdit={() => setModal({ faq: f })}
              onDelete={() => void run(() => removeFaq(f.id), "Pregunta eliminada", "No se pudo eliminar la pregunta")}
            />
          ))}
        </ul>
      </AdminCard>

      <FaqLegalCard content={content} isLoading={isLoading} onSave={saveContent} />

      {modal ? (
        <FaqModal
          key={modal.faq?.id ?? "new"}
          initial={modal.faq}
          onClose={() => setModal(null)}
          onSave={async (faq) => {
            if (await updateFaq(faq)) setModal(null);
          }}
        />
      ) : null}
    </div>
  );
}
