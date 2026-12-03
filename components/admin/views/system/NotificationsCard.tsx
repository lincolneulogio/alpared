import { Bell } from "lucide-react";

import { AdminCard, AdminSwitch } from "@/components/admin";
import { TextField } from "@/components/admin/ui/fields";
import type { SettingsCardProps } from "./settingsCardTypes";

const ALERTS = [
  ["orders", "Avisos de nuevos pedidos"],
  ["payments", "Avisos de cambios de estado de pago"],
  ["stock", "Alertas de stock bajo"],
] as const;

export function NotificationsCard({ form, set, setForm }: SettingsCardProps): React.JSX.Element {
  return (
    <AdminCard title="Notificaciones del sistema">
      <div className="space-y-3">
        {ALERTS.map(([id, label]) => (
          <div key={id} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-[12.5px] font-bold">
              <Bell size={14} className="text-primary" /> {label}
            </span>
            <AdminSwitch checked={form.mailAlerts[id]} onChange={() => setForm((current) => ({ ...current, mailAlerts: { ...current.mailAlerts, [id]: !current.mailAlerts[id] } }))} label={label} />
          </div>
        ))}
        <TextField label="Correo remitente" type="email" value={form.notificationEmail} onChange={(e) => set("notificationEmail", e.target.value)} />
      </div>
    </AdminCard>
  );
}
