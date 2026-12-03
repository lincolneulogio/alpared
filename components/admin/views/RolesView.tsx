"use client";

import { useEffect, useState } from "react";
import { Check, Save, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { AdminCard, AdminSwitch, type AdminBase } from "@/components/admin";
import { ADMIN_PERMISSION_MODULES, DEFAULT_STAFF_MODULE_ACCESS, type AdminPermissionModule } from "@/lib/admin-permissions";
import { cn } from "@/lib/utils";

type StaffPermissionMap = Record<AdminPermissionModule, boolean>;

const ROLE_INFO = [
  { role: "SUPERADMIN", name: "Superadministrador", desc: "Control total de la plataforma y del negocio.", color: "bg-primary" },
  { role: "ADMIN", name: "Administrador", desc: "Acceso operativo configurable por módulo.", color: "bg-accent" },
  { role: "CUSTOMER", name: "Cliente", desc: "Explora el catálogo, compra y administra sus pedidos; sin acceso al panel.", color: "bg-[#2c7a4b]" },
];

function parseStaffPermissions(value: unknown): StaffPermissionMap {
  if (!Array.isArray(value)) throw new Error("Respuesta de permisos inválida");
  const parsed = { ...DEFAULT_STAFF_MODULE_ACCESS };
  const found = new Set<AdminPermissionModule>();

  for (const entry of value) {
    if (typeof entry !== "object" || entry === null || !("module" in entry) || !("enabled" in entry)) continue;
    const moduleKey = entry.module;
    const enabled = entry.enabled;
    if (
      typeof moduleKey !== "string"
      || typeof enabled !== "boolean"
      || !ADMIN_PERMISSION_MODULES.some((item) => item.key === moduleKey)
    ) continue;
    parsed[moduleKey as AdminPermissionModule] = enabled;
    found.add(moduleKey as AdminPermissionModule);
  }

  if (found.size !== ADMIN_PERMISSION_MODULES.length) throw new Error("Faltan permisos de módulos en la respuesta");
  return parsed;
}

export function RolesView({ base }: { base: AdminBase }) {
  void base;
  const [permissions, setPermissions] = useState<StaffPermissionMap>(DEFAULT_STAFF_MODULE_ACCESS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    void fetch("/api/admin/permissions", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "No se pudieron cargar los permisos");
        return parseStaffPermissions(result.staffPermissions);
      })
      .then((nextPermissions) => {
        if (!active) return;
        setPermissions(nextPermissions);
        setLoadError("");
      })
      .catch((cause: unknown) => {
        if (!active) return;
        const message = cause instanceof Error ? cause.message : "No se pudieron cargar los permisos";
        setLoadError(message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const save = async () => {
    setIsSaving(true);
    try {
      const response = await fetch("/api/admin/permissions", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          permissions: ADMIN_PERMISSION_MODULES.map(({ key }) => ({ module: key, enabled: permissions[key] })),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudieron guardar los permisos");
      setPermissions(parseStaffPermissions(result.staffPermissions));
      setSaved(true);
      toast.success("Permisos guardados y aplicados");
      window.setTimeout(() => setSaved(false), 2500);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "No se pudieron guardar los permisos");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-5">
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

      <AdminCard title="Acceso de ADMIN por módulo">
        <p className="mb-3 text-[12px] text-[#66736a] dark:text-muted-foreground">
          Los cambios se guardan en PostgreSQL y se comprueban en cada API. Pedidos, pagos, envíos y estadísticas comparten autorización porque utilizan los mismos datos de pedidos.
          El CMS se agrupa porque contenido, banners y FAQ comparten la misma configuración. Personal, configuración, auditoría y roles permanecen reservados a SUPERADMIN.
        </p>
        {loadError ? <p role="alert" className="mb-3 text-sm text-red-600">{loadError}</p> : null}
        {isLoading ? <p role="status" className="mb-3 text-sm text-[#66736a]">Cargando permisos guardados…</p> : null}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[12.5px]">
            <thead>
              <tr className="text-[#66736a] dark:text-muted-foreground">
                <th scope="col" className="bg-[#faf8f1] px-3 py-2.5 font-semibold first:rounded-l-lg dark:bg-muted">Módulo</th>
                <th scope="col" className="bg-[#faf8f1] px-3 py-2.5 text-center font-semibold dark:bg-muted">SUPERADMIN</th>
                <th scope="col" className="bg-[#faf8f1] px-3 py-2.5 text-center font-semibold dark:bg-muted">ADMIN</th>
                <th scope="col" className="bg-[#faf8f1] px-3 py-2.5 text-center font-semibold last:rounded-r-lg dark:bg-muted">CUSTOMER</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef0ec] dark:divide-border">
              {ADMIN_PERMISSION_MODULES.map(({ key, label }) => (
                <tr key={key}>
                  <td className="px-3 py-2.5 font-semibold">{label}</td>
                  <td className="px-3 py-2.5 text-center">
                    <span className="inline-flex justify-center" title="Acceso completo">
                      <AdminSwitch checked onChange={() => {}} disabled label={`Acceso completo de SUPERADMIN a ${label}`} />
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <span className="inline-flex justify-center" title={permissions[key] ? "Acceso habilitado" : "Sin acceso"}>
                      <AdminSwitch
                        checked={permissions[key]}
                        onChange={() => setPermissions((current) => ({ ...current, [key]: !current[key] }))}
                        disabled={isLoading || isSaving || !!loadError}
                        label={`${permissions[key] ? "Deshabilitar" : "Habilitar"} acceso de ADMIN a ${label}`}
                      />
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <span className="inline-flex justify-center" title="Sin acceso al panel">
                      <AdminSwitch checked={false} onChange={() => {}} disabled label={`Sin acceso de CUSTOMER a ${label}`} />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button
          type="button"
          onClick={save}
          disabled={isLoading || isSaving || !!loadError}
          className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
        >
          {saved ? <Check size={15} /> : <Save size={15} />}
          {isSaving ? "Guardando…" : saved ? "¡Guardado!" : "Guardar permisos"}
        </button>
      </AdminCard>
    </div>
  );
}
