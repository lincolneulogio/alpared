import { culqiConfigured } from "@/lib/payments/culqi";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(
    { culqi: culqiConfigured() },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
