import { Settings2, ShieldCheck } from "lucide-react";

import { AdminCard } from "@/components/admin";

const SECURITY_NOTES = [
  "3 roles: Superadmin, Staff, Cliente.",
  "ADMIN sin acceso a Usuarios, Configuración, Auditoría y Roles.",
  "Sesiones y accesos se revocan desde Personal.",
] as const;

export function SecurityCard(): React.JSX.Element {
  return (
    <AdminCard title="Seguridad y roles">
      <ul className="space-y-2 text-[12.5px] text-[#475467] dark:text-gray-300">
        {SECURITY_NOTES.map((note) => (
          <li key={note} className="flex items-center gap-2"><ShieldCheck size={14} className="text-primary" /> {note}</li>
        ))}
        <li className="flex items-center gap-2"><Settings2 size={14} className="text-primary" /> Auditoría registra quién hizo cada cambio.</li>
      </ul>
    </AdminCard>
  );
}
