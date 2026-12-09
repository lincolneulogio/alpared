import { useMemo } from "react";
import { Mail, Send } from "lucide-react";

import { AdminCard, AdminSearch, GhostButton, PrimaryButton, adminInput } from "@/components/admin";
import { dateLabel, STATUS_LABEL, type ContactMessage } from "./leadsTypes";
import { ToolbarCard } from "./ToolbarCard";

export type ReplyDraft = { id: string | null; text: string };

type Props = {
  messages: ContactMessage[];
  query: string;
  onQueryChange: (value: string) => void;
  busy: string | null;
  reply: ReplyDraft;
  onReplyChange: (reply: ReplyDraft) => void;
  onStatusChange: (id: string, status: ContactMessage["status"]) => void;
  onSendReply: (id: string, message: string) => Promise<boolean>;
};

export function LeadsConsultasTab({ messages, query, onQueryChange, busy, reply, onReplyChange, onStatusChange, onSendReply }: Props): React.JSX.Element {
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return messages.filter((item) => !term || `${item.name} ${item.email} ${item.subject} ${item.message}`.toLowerCase().includes(term));
  }, [messages, query]);

  return (
    <>
      <ToolbarCard>
        <AdminSearch value={query} onChange={onQueryChange} placeholder="Buscar por nombre, correo, asunto o mensaje…" />
      </ToolbarCard>
      {filtered.length === 0 ? <AdminCard><p className="py-6 text-center text-[13px] text-[#66736a]">{messages.length ? "No hay consultas que coincidan." : "Aún no hay consultas recibidas."}</p></AdminCard> : null}
      <div className="grid gap-4 xl:grid-cols-2">
        {filtered.map((item) => (
          <AdminCard key={item.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-heading text-[15px] font-bold">{item.subject}</h2>
                <p className="mt-1 text-[12px] text-[#66736a] dark:text-gray-300">{item.name} · <a href={`mailto:${item.email}`} className="text-primary underline">{item.email}</a>{item.phone ? ` · ${item.phone}` : ""}</p>
                <p className="mt-1 text-[11px] text-[#929b94]">{dateLabel(item.createdAt)}</p>
              </div>
              <select aria-label={`Estado de consulta de ${item.name}`} className={`${adminInput} w-auto min-w-36 py-2 text-[11.5px]`} value={item.status} disabled={busy === item.id} onChange={(event) => onStatusChange(item.id, event.target.value as ContactMessage["status"])}>
                {Object.entries(STATUS_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <p className="mt-4 whitespace-pre-wrap rounded-lg bg-[#faf8f1] p-3 text-[13px] leading-relaxed text-[#34433a] dark:bg-muted dark:text-gray-200">{item.message}</p>
            {item.adminResponse ? (
              <div className="mt-3 rounded-lg border border-[#dce9df] p-3 dark:border-border">
                <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-primary">Última respuesta · {item.respondedAt ? dateLabel(item.respondedAt) : ""}</p>
                <p className="whitespace-pre-wrap text-[12.5px] text-[#475467] dark:text-gray-300">{item.adminResponse}</p>
              </div>
            ) : null}
            {reply.id === item.id ? (
              <form noValidate
                className="mt-3 space-y-2"
                onSubmit={async (event) => {
                  event.preventDefault();
                  if (await onSendReply(item.id, reply.text)) onReplyChange({ id: null, text: "" });
                }}
              >
                <label className="block text-[12px] font-bold" htmlFor={`reply-${item.id}`}>Respuesta por correo</label>
                <textarea id={`reply-${item.id}`} className={`${adminInput} min-h-28 resize-y`} maxLength={5000} value={reply.text} onChange={(event) => onReplyChange({ id: item.id, text: event.target.value })} placeholder="Escribe tu respuesta…" />
                <div className="flex justify-end gap-2">
                  <GhostButton onClick={() => onReplyChange({ id: null, text: "" })}>Cancelar</GhostButton>
                  <PrimaryButton type="submit" disabled={busy === item.id || reply.text.trim().length < 2}><Send size={13} />{busy === item.id ? "Enviando…" : "Enviar respuesta"}</PrimaryButton>
                </div>
              </form>
            ) : (
              <div className="mt-3 flex justify-end"><GhostButton onClick={() => onReplyChange({ id: item.id, text: "" })}><Mail size={13} /> Responder</GhostButton></div>
            )}
          </AdminCard>
        ))}
      </div>
    </>
  );
}
