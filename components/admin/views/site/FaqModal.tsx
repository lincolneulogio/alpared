import { useState } from "react";

import { AdminModal } from "@/components/admin";
import type { FaqItem } from "@/components/admin/data";
import { CheckboxField, TextAreaField, TextField } from "@/components/admin/ui/fields";
import { ModalActions } from "./ModalActions";

type Props = {
  initial?: FaqItem;
  onClose: () => void;
  onSave: (f: FaqItem) => void | Promise<void>;
};

export function FaqModal({ initial, onClose, onSave }: Props): React.JSX.Element {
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
        <TextField label="Pregunta *" required value={question} onChange={(e) => setQuestion(e.target.value)} />
        <TextAreaField label="Respuesta *" required value={answer} onChange={(e) => setAnswer(e.target.value)} rows={7} className="resize-y leading-relaxed" />
        <CheckboxField label="Visible en la web" checked={active} onChange={(e) => setActive(e.target.checked)} />
        <ModalActions onCancel={onClose} />
      </form>
    </AdminModal>
  );
}
