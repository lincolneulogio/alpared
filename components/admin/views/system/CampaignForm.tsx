import { AdminCard, GhostButton, PrimaryButton, adminInput } from "@/components/admin";
import { CAMPAIGN_TYPE_LABEL, type Campaign, type CampaignForm as CampaignFormValue } from "./leadsTypes";

type Props = {
  value: CampaignFormValue;
  onChange: (value: CampaignFormValue) => void;
  onCancel: () => void;
  onSubmit: () => void;
  saving: boolean;
};

const LABEL = "block space-y-1 text-[12px] font-semibold";

export function CampaignForm({ value, onChange, onCancel, onSubmit, saving }: Props): React.JSX.Element {
  return (
    <AdminCard title={value.id ? "Editar borrador" : "Nueva campaña"}>
      <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
        <label className={LABEL}>Nombre interno<input className={adminInput} required minLength={2} maxLength={120} value={value.title} onChange={(event) => onChange({ ...value, title: event.target.value })} placeholder="Novedades de temporada" /></label>
        <label className={LABEL}>Asunto del correo<input className={adminInput} required minLength={2} maxLength={180} value={value.subject} onChange={(event) => onChange({ ...value, subject: event.target.value })} placeholder="Llegaron novedades al catálogo" /></label>
        <label className={LABEL}>
          Tipo de campaña
          <select className={adminInput} value={value.notificationType} onChange={(event) => onChange({ ...value, notificationType: event.target.value as Campaign["notificationType"] })}>
            {Object.entries(CAMPAIGN_TYPE_LABEL).map(([type, label]) => <option key={type} value={type}>{label}</option>)}
          </select>
        </label>
        <label className={LABEL}>Contenido<textarea className={`${adminInput} min-h-44 resize-y`} required minLength={5} maxLength={12000} value={value.content} onChange={(event) => onChange({ ...value, content: event.target.value })} placeholder="Escribe el contenido. Se enviará como texto simple con formato de párrafos." /></label>
        <p className="text-[11px] text-[#66736a]">El envío incluye un enlace para cancelar la suscripción. Las campañas enviadas no se pueden editar ni reenviar.</p>
        <div className="flex justify-end gap-2">
          <GhostButton onClick={onCancel}>Cancelar</GhostButton>
          <PrimaryButton type="submit" disabled={saving}>{saving ? "Guardando…" : "Guardar borrador"}</PrimaryButton>
        </div>
      </form>
    </AdminCard>
  );
}
