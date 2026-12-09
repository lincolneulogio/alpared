import { useState } from "react";

import { AdminModal, GhostButton, PrimaryButton, adminInput } from "@/components/admin";
import type { AdminReview } from "./reviewTypes";
import { Stars } from "./Stars";

type Props = {
  review: AdminReview;
  busy: boolean;
  onClose: () => void;
  onSave: (reply: string | null) => Promise<void>;
};

export function ReviewReplyModal({ review, busy, onClose, onSave }: Props): React.JSX.Element {
  const [text, setText] = useState(review.reply ?? "");
  return (
    <AdminModal title={review.reply ? "Editar respuesta" : "Responder valoración"} onClose={() => { if (!busy) onClose(); }}>
      <form noValidate
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void onSave(text.trim() || null);
        }}
      >
        <div className="rounded-lg bg-[#faf8f1] p-3 text-[12.5px] dark:bg-muted">
          <p className="flex items-center justify-between gap-2 font-bold">{review.customerName} <Stars rating={review.rating} size={12} /></p>
          <p className="mt-1 whitespace-pre-line text-[#475467] dark:text-gray-300">{review.comment}</p>
        </div>
        <label className="block text-[12.5px] font-bold">
          Respuesta pública
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={2000}
            rows={5}
            placeholder="Agradece al cliente o responde a su comentario. Se mostrará debajo de su valoración en la tienda."
            className={`${adminInput} mt-1.5 resize-y leading-relaxed`}
          />
        </label>
        <p className="text-[11.5px] text-[#66736a] dark:text-muted-foreground">Deja el campo vacío y guarda para quitar la respuesta.</p>
        <div className="grid grid-cols-2 gap-2">
          <GhostButton disabled={busy} onClick={onClose}>Cancelar</GhostButton>
          <PrimaryButton type="submit" disabled={busy}>{busy ? "Guardando…" : "Guardar respuesta"}</PrimaryButton>
        </div>
      </form>
    </AdminModal>
  );
}
