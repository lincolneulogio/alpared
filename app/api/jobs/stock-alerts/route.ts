import { cronRoute } from "@/lib/jobs/cron-route";
import { runStockAlerts } from "@/lib/jobs/stock-alerts";

/** Cada hora (vercel.json → schedules): avisa a quienes esperaban un artículo que volvió. */
export const POST = cronRoute("stock-alerts", () => runStockAlerts());
