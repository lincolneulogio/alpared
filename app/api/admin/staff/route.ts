import { getSiteStaffSession } from "@/lib/admin/server-auth";
import { jsonNoStore } from "@/lib/admin/http";
import { cancelStaffInvitation, inviteStaffMember } from "@/lib/admin/staff/invitations";
import { updateStaffMember } from "@/lib/admin/staff/members";
import { loadStaffOverview } from "@/lib/admin/staff/overview";
import { cancelInvitationInput, inviteInput, updateInput } from "@/lib/admin/staff/schemas";

export async function GET() {
  const { error } = await getSiteStaffSession(true);
  if (error) return error;

  return jsonNoStore(await loadStaffOverview());
}

export async function POST(request: Request) {
  const { session, error } = await getSiteStaffSession(true);
  if (error) return error;

  const parsed = inviteInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Datos de invitación inválidos" },
      { status: 400 },
    );
  }

  const result = await inviteStaffMember(session.user, parsed.data);
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status });
  return Response.json({ ok: true }, { status: 201 });
}

export async function PATCH(request: Request) {
  const { session, error } = await getSiteStaffSession(true);
  if (error) return error;

  const parsed = updateInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Actualización de personal inválida" }, { status: 400 });
  }

  const result = await updateStaffMember(session.user, parsed.data);
  if (result.status !== 200) return Response.json({ error: result.error }, { status: result.status });
  return Response.json(result.user);
}

export async function DELETE(request: Request) {
  const { session, error } = await getSiteStaffSession(true);
  if (error) return error;

  const parsed = cancelInvitationInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invitación inválida" }, { status: 400 });

  const result = await cancelStaffInvitation(session.user, parsed.data.id);
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status });
  return Response.json({ ok: true });
}
