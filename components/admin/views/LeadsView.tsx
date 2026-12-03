"use client";

import { useState } from "react";
import { Megaphone, MessageSquare, Users, type LucideIcon } from "lucide-react";

import { AdminCard } from "@/components/admin";
import { LeadsCampanasTab } from "./system/LeadsCampanasTab";
import { LeadsConsultasTab, type ReplyDraft } from "./system/LeadsConsultasTab";
import { LeadsSuscriptoresTab } from "./system/LeadsSuscriptoresTab";
import type { CampaignForm, LeadsTab } from "./system/leadsTypes";
import { useLeads } from "./system/useLeads";

export function LeadsView(): React.JSX.Element {
  const leads = useLeads();
  const [tab, setTab] = useState<LeadsTab>("consultas");
  const [query, setQuery] = useState("");
  const [reply, setReply] = useState<ReplyDraft>({ id: null, text: "" });
  const [campaignForm, setCampaignForm] = useState<CampaignForm | null>(null);

  const tabs: { id: LeadsTab; label: string; count: number; icon: LucideIcon }[] = [
    { id: "consultas", label: "Consultas", count: leads.messages.length, icon: MessageSquare },
    { id: "suscriptores", label: "Suscriptores", count: leads.activeSubscribers, icon: Users },
    { id: "campanas", label: "Campañas", count: leads.campaigns.length, icon: Megaphone },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 rounded-xl bg-white p-2 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]">
        {tabs.map(({ id, label, count, icon: Icon }) => (
          <button key={id} type="button" onClick={() => { setTab(id); setQuery(""); }} aria-pressed={tab === id}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-[13px] font-bold transition-colors ${tab === id ? "bg-primary text-white" : "text-[#475467] hover:bg-[#f4f6f0] dark:text-gray-300 dark:hover:bg-muted"}`}>
            <Icon size={15} /> {label}<span className={`rounded-full px-1.5 py-0.5 text-[10px] ${tab === id ? "bg-white/20" : "bg-[#eef3ec] dark:bg-muted"}`}>{count}</span>
          </button>
        ))}
      </div>

      {leads.error ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">{leads.error}</p> : null}
      {leads.loading ? <AdminCard><p className="py-8 text-center text-sm text-[#66736a]">Cargando…</p></AdminCard> : null}

      {!leads.loading && tab === "consultas" ? (
        <LeadsConsultasTab
          messages={leads.messages}
          query={query}
          onQueryChange={setQuery}
          busy={leads.busy}
          reply={reply}
          onReplyChange={setReply}
          onStatusChange={(id, status) => void leads.updateLeadStatus(id, status)}
          onSendReply={leads.sendReply}
        />
      ) : null}
      {!leads.loading && tab === "suscriptores" ? (
        <LeadsSuscriptoresTab
          subscribers={leads.subscribers}
          activeCount={leads.activeSubscribers}
          query={query}
          onQueryChange={setQuery}
          busy={leads.busy}
          onToggle={(subscriber) => void leads.toggleSubscriber(subscriber)}
        />
      ) : null}
      {!leads.loading && tab === "campanas" ? (
        <LeadsCampanasTab
          campaigns={leads.campaigns}
          hasActiveSubscribers={leads.activeSubscribers > 0}
          busy={leads.busy}
          form={campaignForm}
          onFormChange={setCampaignForm}
          onSave={leads.saveCampaign}
          onSend={(campaign) => void leads.sendCampaign(campaign)}
          onDelete={(campaign) => void leads.deleteCampaign(campaign)}
        />
      ) : null}
    </div>
  );
}
