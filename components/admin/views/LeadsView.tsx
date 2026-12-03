"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Check, Download, Mail, Megaphone, MessageSquare, Pencil, Plus, Send, Users } from "lucide-react";
import { AdminCard, AdminSearch, GhostButton, PrimaryButton, adminInput } from "@/components/admin";
import { downloadCSV } from "@/components/admin/ui";

type ContactMessage = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: "pending" | "in_progress" | "resolved";
  adminResponse: string | null;
  respondedAt: string | null;
  createdAt: string;
};
type Subscriber = { id: string; email: string; active: boolean; createdAt: string };
type Campaign = {
  id: string;
  title: string;
  subject: string;
  content: string;
  notificationType: "promociones" | "novedades" | "fundo";
  status: "draft" | "sending" | "sent" | "failed";
  recipientCount: number;
  lastError: string | null;
  sentAt: string | null;
  createdAt: string;
};
type Tab = "consultas" | "suscriptores" | "campanas";
type CampaignForm = { id?: string; title: string; subject: string; content: string; notificationType: Campaign["notificationType"] };

const CAMPAIGN_TYPE_LABEL: Record<Campaign["notificationType"], string> = {
  promociones: "Promociones",
  novedades: "Novedades del catálogo",
  fundo: "Noticias de AlpaRed",
};

const STATUS_LABEL: Record<ContactMessage["status"], string> = {
  pending: "Pendiente",
  in_progress: "En seguimiento",
  resolved: "Resuelta",
};

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export function LeadsView() {
  const [tab, setTab] = useState<Tab>("consultas");
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [replyId, setReplyId] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [campaignForm, setCampaignForm] = useState<CampaignForm | null>(null);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [leadResponse, newsletterResponse, campaignResponse] = await Promise.all([
        fetch("/api/admin/leads", { cache: "no-store" }),
        fetch("/api/admin/newsletter", { cache: "no-store" }),
        fetch("/api/admin/campaigns", { cache: "no-store" }),
      ]);
      const [leadData, newsletterData, campaignData] = await Promise.all([
        leadResponse.json(), newsletterResponse.json(), campaignResponse.json(),
      ]);
      if (!leadResponse.ok) throw new Error(leadData.error ?? "No se pudieron cargar las consultas");
      if (!newsletterResponse.ok) throw new Error(newsletterData.error ?? "No se pudieron cargar los suscriptores");
      if (!campaignResponse.ok) throw new Error(campaignData.error ?? "No se pudieron cargar las campañas");
      setMessages(leadData.messages);
      setSubscribers(newsletterData.subscribers);
      setCampaigns(campaignData.campaigns);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudieron cargar los datos");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  const filteredMessages = useMemo(() => {
    const term = query.trim().toLowerCase();
    return messages.filter((item) => !term || `${item.name} ${item.email} ${item.subject} ${item.message}`.toLowerCase().includes(term));
  }, [messages, query]);
  const filteredSubscribers = useMemo(() => {
    const term = query.trim().toLowerCase();
    return subscribers.filter((item) => !term || item.email.toLowerCase().includes(term));
  }, [subscribers, query]);

  async function updateLeadStatus(id: string, status: ContactMessage["status"]) {
    setBusy(id);
    setError("");
    try {
      const response = await fetch("/api/admin/leads", {
        method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, status }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo actualizar la consulta");
      setMessages((current) => current.map((item) => item.id === id ? result : item));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo actualizar la consulta");
    } finally {
      setBusy(null);
    }
  }

  async function sendReply(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    setBusy(id);
    setError("");
    try {
      const response = await fetch("/api/admin/leads/reply", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, message: reply }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo enviar la respuesta");
      setMessages((current) => current.map((item) => item.id === id ? result : item));
      setReplyId(null);
      setReply("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo enviar la respuesta");
    } finally {
      setBusy(null);
    }
  }

  async function toggleSubscriber(subscriber: Subscriber) {
    setBusy(subscriber.id);
    setError("");
    try {
      const response = await fetch("/api/admin/newsletter", {
        method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: subscriber.id, active: !subscriber.active }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo actualizar al suscriptor");
      setSubscribers((current) => current.map((item) => item.id === result.id ? result : item));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo actualizar al suscriptor");
    } finally {
      setBusy(null);
    }
  }

  async function saveCampaign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!campaignForm) return;
    setBusy("campaign");
    setError("");
    try {
      const response = await fetch("/api/admin/campaigns", {
        method: campaignForm.id ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(campaignForm),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo guardar la campaña");
      setCampaigns((current) => campaignForm.id
        ? current.map((item) => item.id === result.id ? result : item)
        : [result, ...current]);
      setCampaignForm(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo guardar la campaña");
    } finally {
      setBusy(null);
    }
  }

  async function sendCampaign(campaign: Campaign) {
    if (!window.confirm(`¿Enviar “${campaign.title}” a los ${subscribers.filter((item) => item.active).length} suscriptores activos?`)) return;
    setBusy(campaign.id);
    setError("");
    try {
      const response = await fetch(`/api/admin/campaigns/${campaign.id}/send`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo enviar la campaña");
      setCampaigns((current) => current.map((item) => item.id === result.id ? result : item));
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "No se pudo enviar la campaña";
      await load();
      setError(message);
    } finally {
      setBusy(null);
    }
  }

  async function deleteCampaign(campaign: Campaign) {
    if (!window.confirm(`¿Eliminar el borrador “${campaign.title}”?`)) return;
    setBusy(campaign.id);
    setError("");
    try {
      const response = await fetch(`/api/admin/campaigns?id=${encodeURIComponent(campaign.id)}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo eliminar la campaña");
      setCampaigns((current) => current.filter((item) => item.id !== campaign.id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo eliminar la campaña");
    } finally {
      setBusy(null);
    }
  }

  const tabs: { id: Tab; label: string; count: number; icon: typeof MessageSquare }[] = [
    { id: "consultas", label: "Consultas", count: messages.length, icon: MessageSquare },
    { id: "suscriptores", label: "Suscriptores", count: subscribers.filter((item) => item.active).length, icon: Users },
    { id: "campanas", label: "Campañas", count: campaigns.length, icon: Megaphone },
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

      {error ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">{error}</p> : null}
      {loading ? <AdminCard><p className="py-8 text-center text-sm text-[#66736a]">Cargando…</p></AdminCard> : null}

      {!loading && tab === "consultas" ? <>
        <div className="rounded-xl bg-white p-4 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]">
          <AdminSearch value={query} onChange={setQuery} placeholder="Buscar por nombre, correo, asunto o mensaje…" />
        </div>
        {filteredMessages.length === 0 ? <AdminCard><p className="py-6 text-center text-[13px] text-[#66736a]">{messages.length ? "No hay consultas que coincidan." : "Aún no hay consultas recibidas."}</p></AdminCard> : null}
        <div className="grid gap-4 xl:grid-cols-2">
          {filteredMessages.map((item) => (
            <AdminCard key={item.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-heading text-[15px] font-bold">{item.subject}</h2>
                  <p className="mt-1 text-[12px] text-[#66736a] dark:text-gray-300">{item.name} · <a href={`mailto:${item.email}`} className="text-primary underline">{item.email}</a>{item.phone ? ` · ${item.phone}` : ""}</p>
                  <p className="mt-1 text-[11px] text-[#929b94]">{dateLabel(item.createdAt)}</p>
                </div>
                <select aria-label={`Estado de consulta de ${item.name}`} className={`${adminInput} w-auto min-w-36 py-2 text-[11.5px]`} value={item.status} disabled={busy === item.id} onChange={(event) => void updateLeadStatus(item.id, event.target.value as ContactMessage["status"])}>
                  {Object.entries(STATUS_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>
              <p className="mt-4 whitespace-pre-wrap rounded-lg bg-[#faf8f1] p-3 text-[13px] leading-relaxed text-[#34433a] dark:bg-muted dark:text-gray-200">{item.message}</p>
              {item.adminResponse ? <div className="mt-3 rounded-lg border border-[#dce9df] p-3 dark:border-border"><p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-primary">Última respuesta · {item.respondedAt ? dateLabel(item.respondedAt) : ""}</p><p className="whitespace-pre-wrap text-[12.5px] text-[#475467] dark:text-gray-300">{item.adminResponse}</p></div> : null}
              {replyId === item.id ? <form className="mt-3 space-y-2" onSubmit={(event) => void sendReply(event, item.id)}>
                <label className="block text-[12px] font-bold" htmlFor={`reply-${item.id}`}>Respuesta por correo</label>
                <textarea id={`reply-${item.id}`} className={`${adminInput} min-h-28 resize-y`} maxLength={5000} required value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Escribe tu respuesta…" />
                <div className="flex justify-end gap-2"><GhostButton onClick={() => { setReplyId(null); setReply(""); }}>Cancelar</GhostButton><PrimaryButton type="submit" disabled={busy === item.id || reply.trim().length < 2}><Send size={13} />{busy === item.id ? "Enviando…" : "Enviar respuesta"}</PrimaryButton></div>
              </form> : <div className="mt-3 flex justify-end"><GhostButton onClick={() => { setReplyId(item.id); setReply(""); }}><Mail size={13} /> Responder</GhostButton></div>}
            </AdminCard>
          ))}
        </div>
      </> : null}

      {!loading && tab === "suscriptores" ? <>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <div className="rounded-xl bg-white p-4 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]"><AdminSearch value={query} onChange={setQuery} placeholder="Buscar correo…" /></div>
          <GhostButton className="px-3 py-2 text-[12px]" onClick={() => downloadCSV("suscriptores-newsletter.csv", [["Correo", "Estado", "Fecha de suscripción"], ...filteredSubscribers.map((item) => [item.email, item.active ? "Activo" : "Dado de baja", dateLabel(item.createdAt)])])}><Download size={13} /> Exportar CSV</GhostButton>
        </div>
        <AdminCard title={`${subscribers.length} suscriptores · ${subscribers.filter((item) => item.active).length} activos`}>
          {filteredSubscribers.length ? <ul className="divide-y divide-[#eef0ec] dark:divide-border">{filteredSubscribers.map((subscriber) => <li key={subscriber.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <span><span className="block text-[13px] font-bold">{subscriber.email}</span><span className="text-[11px] text-[#66736a] dark:text-gray-300">Suscrito el {dateLabel(subscriber.createdAt)}</span></span>
            <span className="flex items-center gap-3"><span className={`text-[11px] font-bold ${subscriber.active ? "text-[#1a7f4b]" : "text-[#929b94]"}`}>{subscriber.active ? "Activo" : "Dado de baja"}</span><button type="button" className="rounded-lg border border-[#e5e8e3] px-3 py-2 text-[11.5px] font-bold hover:border-primary hover:text-primary disabled:opacity-50 dark:border-border" disabled={busy === subscriber.id} onClick={() => void toggleSubscriber(subscriber)}>{subscriber.active ? "Dar de baja" : "Reactivar"}</button></span>
          </li>)}</ul> : <p className="py-6 text-center text-[13px] text-[#66736a]">No hay suscriptores que coincidan.</p>}
        </AdminCard>
      </> : null}

      {!loading && tab === "campanas" ? <>
        {campaignForm ? <AdminCard title={campaignForm.id ? "Editar borrador" : "Nueva campaña"}>
          <form className="space-y-3" onSubmit={(event) => void saveCampaign(event)}>
            <label className="block space-y-1 text-[12px] font-semibold">Nombre interno<input className={adminInput} required minLength={2} maxLength={120} value={campaignForm.title} onChange={(event) => setCampaignForm({ ...campaignForm, title: event.target.value })} placeholder="Novedades de temporada" /></label>
            <label className="block space-y-1 text-[12px] font-semibold">Asunto del correo<input className={adminInput} required minLength={2} maxLength={180} value={campaignForm.subject} onChange={(event) => setCampaignForm({ ...campaignForm, subject: event.target.value })} placeholder="Llegaron novedades al catálogo" /></label>
            <label className="block space-y-1 text-[12px] font-semibold">Tipo de campaña<select className={adminInput} value={campaignForm.notificationType} onChange={(event) => setCampaignForm({ ...campaignForm, notificationType: event.target.value as Campaign["notificationType"] })}><option value="promociones">Promociones</option><option value="novedades">Novedades del catálogo</option><option value="fundo">Noticias de AlpaRed</option></select></label>
            <label className="block space-y-1 text-[12px] font-semibold">Contenido<textarea className={`${adminInput} min-h-44 resize-y`} required minLength={5} maxLength={12000} value={campaignForm.content} onChange={(event) => setCampaignForm({ ...campaignForm, content: event.target.value })} placeholder="Escribe el contenido. Se enviará como texto simple con formato de párrafos." /></label>
            <p className="text-[11px] text-[#66736a]">El envío incluye un enlace para cancelar la suscripción. Las campañas enviadas no se pueden editar ni reenviar.</p>
            <div className="flex justify-end gap-2"><GhostButton onClick={() => setCampaignForm(null)}>Cancelar</GhostButton><PrimaryButton type="submit" disabled={busy === "campaign"}>{busy === "campaign" ? "Guardando…" : "Guardar borrador"}</PrimaryButton></div>
          </form>
        </AdminCard> : <div className="flex justify-end"><PrimaryButton onClick={() => setCampaignForm({ title: "", subject: "", content: "", notificationType: "promociones" })}><Plus size={14} /> Nueva campaña</PrimaryButton></div>}
        {campaigns.length === 0 ? <AdminCard><p className="py-6 text-center text-[13px] text-[#66736a]">Todavía no hay campañas. Crea un borrador para empezar.</p></AdminCard> : <div className="grid gap-4 xl:grid-cols-2">{campaigns.map((campaign) => <AdminCard key={campaign.id}>
          <div className="flex items-start justify-between gap-3"><div><h2 className="font-heading text-[15px] font-bold">{campaign.title}</h2><p className="mt-1 text-[12px] text-[#66736a] dark:text-gray-300">{CAMPAIGN_TYPE_LABEL[campaign.notificationType]} · Asunto: {campaign.subject}</p><p className="mt-1 text-[11px] text-[#929b94]">Creada {dateLabel(campaign.createdAt)}</p></div><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${campaign.status === "sent" ? "bg-[#e7f3ea] text-[#1a7f4b]" : campaign.status === "failed" ? "bg-red-100 text-red-700" : "bg-[#f2f3ed] text-[#66736a]"}`}>{campaign.status === "sent" ? "Enviada" : campaign.status === "sending" ? "Enviando" : campaign.status === "failed" ? "Fallida" : "Borrador"}</span></div>
          <p className="mt-3 line-clamp-4 whitespace-pre-wrap text-[12.5px] leading-relaxed text-[#475467] dark:text-gray-300">{campaign.content}</p>
          {campaign.status === "sent" ? <p className="mt-3 flex items-center gap-1.5 text-[11.5px] font-semibold text-[#1a7f4b]"><Check size={13} /> Enviada a {campaign.recipientCount} suscriptores{campaign.sentAt ? ` · ${dateLabel(campaign.sentAt)}` : ""}</p> : null}
          {campaign.lastError ? <p className="mt-3 rounded-md bg-red-50 p-2 text-[11px] text-red-700">{campaign.lastError}</p> : null}
          {campaign.status === "draft" ? <div className="mt-4 flex justify-end gap-2"><GhostButton onClick={() => setCampaignForm({ id: campaign.id, title: campaign.title, subject: campaign.subject, content: campaign.content, notificationType: campaign.notificationType })}><Pencil size={13} /> Editar</GhostButton><GhostButton className="text-red-600 hover:border-red-300 hover:text-red-700" disabled={busy === campaign.id} onClick={() => void deleteCampaign(campaign)}>Eliminar</GhostButton><PrimaryButton disabled={busy !== null || subscribers.every((item) => !item.active)} onClick={() => void sendCampaign(campaign)}><Send size={13} />{busy === campaign.id ? "Enviando…" : "Enviar campaña"}</PrimaryButton></div> : campaign.status === "failed" ? <p className="mt-3 text-[11px] text-[#66736a]">No se puede reenviar una campaña fallida, para evitar correos duplicados.</p> : null}
        </AdminCard>)}</div>}
      </> : null}
    </div>
  );
}
