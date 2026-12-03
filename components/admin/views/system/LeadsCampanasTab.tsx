import { Plus } from "lucide-react";

import { AdminCard, PrimaryButton } from "@/components/admin";
import { CampaignCard } from "./CampaignCard";
import { CampaignForm } from "./CampaignForm";
import type { Campaign, CampaignForm as CampaignFormValue } from "./leadsTypes";

const EMPTY_FORM: CampaignFormValue = { title: "", subject: "", content: "", notificationType: "promociones" };

type Props = {
  campaigns: Campaign[];
  hasActiveSubscribers: boolean;
  busy: string | null;
  form: CampaignFormValue | null;
  onFormChange: (form: CampaignFormValue | null) => void;
  onSave: (form: CampaignFormValue) => Promise<boolean>;
  onSend: (campaign: Campaign) => void;
  onDelete: (campaign: Campaign) => void;
};

export function LeadsCampanasTab({ campaigns, hasActiveSubscribers, busy, form, onFormChange, onSave, onSend, onDelete }: Props): React.JSX.Element {
  return (
    <>
      {form ? (
        <CampaignForm
          value={form}
          onChange={onFormChange}
          onCancel={() => onFormChange(null)}
          onSubmit={() => void onSave(form).then((ok) => { if (ok) onFormChange(null); })}
          saving={busy === "campaign"}
        />
      ) : (
        <div className="flex justify-end"><PrimaryButton onClick={() => onFormChange(EMPTY_FORM)}><Plus size={14} /> Nueva campaña</PrimaryButton></div>
      )}
      {campaigns.length === 0 ? <AdminCard><p className="py-6 text-center text-[13px] text-[#66736a]">Todavía no hay campañas. Crea un borrador para empezar.</p></AdminCard> : (
        <div className="grid gap-4 xl:grid-cols-2">
          {campaigns.map((campaign) => (
            <CampaignCard
              key={campaign.id}
              campaign={campaign}
              busy={busy}
              canSend={hasActiveSubscribers}
              onEdit={() => onFormChange({ id: campaign.id, title: campaign.title, subject: campaign.subject, content: campaign.content, notificationType: campaign.notificationType })}
              onDelete={() => onDelete(campaign)}
              onSend={() => onSend(campaign)}
            />
          ))}
        </div>
      )}
    </>
  );
}
