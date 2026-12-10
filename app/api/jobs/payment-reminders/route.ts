import { cronRoute } from "@/lib/jobs/cron-route";
import { runPaymentReminders } from "@/lib/jobs/payment-reminders";

/** Cada hora (vercel.json → schedules): recordatorios del adelanto y vencimiento de solicitudes. */
export const POST = cronRoute("payment-reminders", () => runPaymentReminders());
