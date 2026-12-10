import { cronRoute } from "@/lib/jobs/cron-route";
import { runCleanup } from "@/lib/jobs/cleanup";

/** Cada día (vercel.json → schedules): borra sesiones, códigos y contadores vencidos. */
export const POST = cronRoute("cleanup", () => runCleanup());
