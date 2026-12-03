export type ContactMessage = {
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

export type Subscriber = { id: string; email: string; active: boolean; createdAt: string };

export type Campaign = {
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

export type CampaignForm = {
  id?: string;
  title: string;
  subject: string;
  content: string;
  notificationType: Campaign["notificationType"];
};

export type LeadsTab = "consultas" | "suscriptores" | "campanas";

export const CAMPAIGN_TYPE_LABEL: Record<Campaign["notificationType"], string> = {
  promociones: "Promociones",
  novedades: "Novedades del catálogo",
  fundo: "Noticias de AlpaRed",
};

export const STATUS_LABEL: Record<ContactMessage["status"], string> = {
  pending: "Pendiente",
  in_progress: "En seguimiento",
  resolved: "Resuelta",
};

export function dateLabel(value: string): string {
  return new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}
