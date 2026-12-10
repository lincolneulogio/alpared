import { ShieldCheck } from "lucide-react";

import { AdminCard } from "@/components/admin";
import { cn } from "@/lib/utils";

const ROLE_INFO = [
  { role: "SUPERADMIN", name: "Superadministrador", desc: "Control total de la plataforma y del negocio.", color: "bg-primary" },
  { role: "ADMIN", name: "Administrador", desc: "Acceso configurable por área, lectura y acción.", color: "bg-accent" },
  { role: "CUSTOMER", name: "Cliente", desc: "Explora el catálogo, compra y administra sus pedidos; sin acceso al panel.", color: "bg-[#2c7a4b]" },
];

export function RoleInfoCards(): React.JSX.Element {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {ROLE_INFO.map((role) => (
        <AdminCard key={role.role}>
          <p className="flex items-center gap-2">
            <span className={cn("flex h-10 w-10 items-center justify-center rounded-full text-white", role.color)}>
              <ShieldCheck size={18} />
            </span>
            <span className="font-heading text-[15px] font-bold">{role.role}</span>
          </p>
          <p className="mt-1 text-[13px] font-bold">{role.name}</p>
          <p className="mt-1 text-[12px] leading-relaxed text-[#66736a] dark:text-muted-foreground">{role.desc}</p>
        </AdminCard>
      ))}
    </div>
  );
}
