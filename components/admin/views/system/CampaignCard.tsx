import { Check, Pencil, Send } from "lucide-react";

import { AdminCard, GhostButton, PrimaryButton } from "@/components/admin";
import { CAMPAIGN_TYPE_LABEL, dateLabel, type Campaign } from "./leadsTypes";

const STATUS_BADGE: Record<Campaign["status"], { label: string; className: string }> = {
  sent: { label: "Enviada", className: "bg-[#e7f3ea] text-[#1a7f4b]" },
  sending: { label: "Enviando", className: "bg-[#f2f3ed] text-[#66736a]" },
  failed: { label: "Fallida", className: "bg-red-100 text-red-700" },
  draft: { label: "Borrador", className: "bg-[#f2f3ed] text-[#66736a]" },
};

type Props = {
  campaign: Campaign;
  busy: string | null;
  canSend: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onSend: () => void;
};

export function CampaignCard({ campaign, busy, canSend, onEdit, onDelete, onSend }: Props): React.JSX.Element {
  const badge = STATUS_BADGE[campaign.status];
  return (
    <AdminCard>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-[15px] font-bold">{campaign.title}</h2>
          <p className="mt-1 text-[12px] text-[#66736a] dark:text-gray-300">{CAMPAIGN_TYPE_LABEL[campaign.notificationType]} · Asunto: {campaign.subject}</p>
          <p className="mt-1 text-[11px] text-[#929b94]">Creada {dateLabel(campaign.createdAt)}</p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${badge.className}`}>{badge.label}</span>
      </div>
      <p className="mt-3 line-clamp-4 whitespace-pre-wrap text-[12.5px] leading-relaxed text-[#475467] dark:text-gray-300">{campaign.content}</p>
      {campaign.status === "sent" ? <p className="mt-3 flex items-center gap-1.5 text-[11.5px] font-semibold text-[#1a7f4b]"><Check size={13} /> Enviada a {campaign.recipientCount} suscriptores{campaign.sentAt ? ` · ${dateLabel(campaign.sentAt)}` : ""}</p> : null}
      {campaign.lastError ? <p className="mt-3 rounded-md bg-red-50 p-2 text-[11px] text-red-700">{campaign.lastError}</p> : null}
      {campaign.status === "draft" ? (
        <div className="mt-4 flex justify-end gap-2">
          <GhostButton onClick={onEdit}><Pencil size={13} /> Editar</GhostButton>
          <GhostButton className="text-red-600 hover:border-red-300 hover:text-red-700" disabled={busy === campaign.id} onClick={onDelete}>Eliminar</GhostButton>
          <PrimaryButton disabled={busy !== null || !canSend} onClick={onSend}><Send size={13} />{busy === campaign.id ? "Enviando…" : "Enviar campaña"}</PrimaryButton>
        </div>
      ) : campaign.status === "failed" ? <p className="mt-3 text-[11px] text-[#66736a]">No se puede reenviar una campaña fallida, para evitar correos duplicados.</p> : null}
    </AdminCard>
  );
}
