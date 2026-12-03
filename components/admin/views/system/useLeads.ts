import { useEffect, useState } from "react";

import { adminGet, adminSend } from "@/lib/admin/client-request";
import type { Campaign, CampaignForm, ContactMessage, Subscriber } from "./leadsTypes";
import { errorMessage } from "@/lib/admin/client-request";

/** Datos y mutaciones de consultas, suscriptores y campañas. `busy` es la clave en curso. */
export function useLeads() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [leads, newsletter, campaignList] = await Promise.all([
        adminGet<{ messages: ContactMessage[] }>("/api/admin/leads", "No se pudieron cargar las consultas"),
        adminGet<{ subscribers: Subscriber[] }>("/api/admin/newsletter", "No se pudieron cargar los suscriptores"),
        adminGet<{ campaigns: Campaign[] }>("/api/admin/campaigns", "No se pudieron cargar las campañas"),
      ]);
      setMessages(leads.messages);
      setSubscribers(newsletter.subscribers);
      setCampaigns(campaignList.campaigns);
    } catch (cause) {
      setError(errorMessage(cause, "No se pudieron cargar los datos"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  /** Marca `busyKey`, limpia el error y ejecuta la petición; los fallos se muestran en `error`. */
  async function act(busyKey: string, fallback: string, request: () => Promise<void>, onError?: (message: string) => Promise<void>): Promise<boolean> {
    setBusy(busyKey);
    setError("");
    try {
      await request();
      return true;
    } catch (cause) {
      const message = errorMessage(cause, fallback);
      if (onError) await onError(message);
      else setError(message);
      return false;
    } finally {
      setBusy(null);
    }
  }

  const replaceMessage = (result: ContactMessage) => setMessages((current) => current.map((item) => (item.id === result.id ? result : item)));
  const replaceCampaign = (result: Campaign) => setCampaigns((current) => current.map((item) => (item.id === result.id ? result : item)));
  const activeSubscribers = subscribers.filter((item) => item.active).length;

  const updateLeadStatus = (id: string, status: ContactMessage["status"]) =>
    act(id, "No se pudo actualizar la consulta", async () => {
      replaceMessage(await adminSend<ContactMessage>("/api/admin/leads", "PATCH", "No se pudo actualizar la consulta", { id, status }));
    });

  const sendReply = (id: string, message: string) =>
    act(id, "No se pudo enviar la respuesta", async () => {
      replaceMessage(await adminSend<ContactMessage>("/api/admin/leads/reply", "POST", "No se pudo enviar la respuesta", { id, message }));
    });

  const toggleSubscriber = (subscriber: Subscriber) =>
    act(subscriber.id, "No se pudo actualizar al suscriptor", async () => {
      const result = await adminSend<Subscriber>("/api/admin/newsletter", "PATCH", "No se pudo actualizar al suscriptor", { id: subscriber.id, active: !subscriber.active });
      setSubscribers((current) => current.map((item) => (item.id === result.id ? result : item)));
    });

  const saveCampaign = (form: CampaignForm) =>
    act("campaign", "No se pudo guardar la campaña", async () => {
      const result = await adminSend<Campaign>("/api/admin/campaigns", form.id ? "PATCH" : "POST", "No se pudo guardar la campaña", form);
      setCampaigns((current) => (form.id ? current.map((item) => (item.id === result.id ? result : item)) : [result, ...current]));
    });

  const sendCampaign = async (campaign: Campaign): Promise<void> => {
    if (!window.confirm(`¿Enviar “${campaign.title}” a los ${activeSubscribers} suscriptores activos?`)) return;
    await act(campaign.id, "No se pudo enviar la campaña", async () => {
      replaceCampaign(await adminSend<Campaign>(`/api/admin/campaigns/${campaign.id}/send`, "POST", "No se pudo enviar la campaña"));
    }, async (message) => {
      await load();
      setError(message);
    });
  };

  const deleteCampaign = async (campaign: Campaign): Promise<void> => {
    if (!window.confirm(`¿Eliminar el borrador “${campaign.title}”?`)) return;
    await act(campaign.id, "No se pudo eliminar la campaña", async () => {
      await adminSend<unknown>(`/api/admin/campaigns?id=${encodeURIComponent(campaign.id)}`, "DELETE", "No se pudo eliminar la campaña");
      setCampaigns((current) => current.filter((item) => item.id !== campaign.id));
    });
  };

  return {
    messages, subscribers, campaigns, loading, error, busy, activeSubscribers,
    updateLeadStatus, sendReply, toggleSubscriber, saveCampaign, sendCampaign, deleteCampaign,
  };
}
