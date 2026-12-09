import { useState } from "react";
import { AdminModal, AdminSearch, GhostButton, PrimaryButton, adminInput } from "@/components/admin";
import { PERU_DEPARTMENTS, type ShippingZone } from "@/lib/site/types";
import { cn } from "@/lib/utils";
import { fold } from "./zoneClaims";

interface ZoneModalProps {
  initial: ShippingZone;
  zones: ShippingZone[];
  onClose: () => void;
  onSave: (zone: ShippingZone) => void;
  onPreview?: (departments: string[]) => void;
  saving: boolean;
}

const LABEL_CLASS = "block text-[12.5px] font-bold text-[#17251c] dark:text-white";

export function ZoneModal({ initial, zones, onClose, onSave, onPreview, saving }: ZoneModalProps) {
  const [name, setName] = useState(initial.name);
  const [days, setDays] = useState(initial.days);
  const [departments, setDepartments] = useState(initial.departments);
  const [departmentQuery, setDepartmentQuery] = useState("");

  const needle = fold(departmentQuery.trim());
  const visibleDepartments = PERU_DEPARTMENTS.filter((department) => fold(department).includes(needle));

  const ownerName = (department: string) =>
    zones.find((zone) => zone.id !== initial.id && zone.id !== "recojo" && zone.departments.includes(department) && !departments.includes(department))?.name;

  const toggleDepartment = (department: string, checked: boolean) => {
    const next = checked ? [...departments, department] : departments.filter((value) => value !== department);
    setDepartments(next);
    onPreview?.(next);
  };

  return (
    <AdminModal title={`Editar ${initial.name}`} onClose={onClose} wide>
      <form noValidate
        onSubmit={(event) => {
          event.preventDefault();
          onSave({
            ...initial,
            name: name.trim() || initial.name,
            days: days.trim() || initial.days,
            departments: initial.id === "recojo" ? [] : departments,
          });
        }}
        className="space-y-4"
      >
        <label className={LABEL_CLASS}>
          Nombre de la zona
          <input value={name} onChange={(event) => setName(event.target.value)} className={`${adminInput} mt-1.5`} />
        </label>
        <div className="grid gap-3">
          <label className={LABEL_CLASS}>
            Plazo de entrega
            <input value={days} onChange={(event) => setDays(event.target.value)} className={`${adminInput} mt-1.5`} />
          </label>
        </div>

        {initial.id === "recojo" ? (
          <p className="rounded-lg bg-[#f4f1e4] px-3 py-2.5 text-[12.5px] text-[#6b5018] dark:bg-amber-400/10 dark:text-amber-200">
            Esta zona es solo para recojos coordinados. No cubre departamentos.
          </p>
        ) : (
          <fieldset className="space-y-2">
            <legend className="text-[12.5px] font-bold text-[#17251c] dark:text-white">
              Departamentos <span className="font-semibold text-[#66736a] dark:text-gray-300">({departments.length} seleccionados)</span>
            </legend>
            <AdminSearch value={departmentQuery} onChange={setDepartmentQuery} placeholder="Buscar departamento..." />
            <div className="grid max-h-64 grid-cols-1 gap-1.5 overflow-y-auto rounded-xl border border-[#e5e8e3] p-2 sm:grid-cols-2 dark:border-border">
              {visibleDepartments.map((department) => {
                const checked = departments.includes(department);
                const owner = ownerName(department);
                return (
                  <label
                    key={department}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[12.5px] font-medium transition-colors",
                      checked ? "bg-[#eef7f0] text-[#14663c] dark:bg-[#1b3427] dark:text-[#c9e6d4]" : "hover:bg-[#f4f6f0] dark:hover:bg-muted",
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(event) => toggleDepartment(department, event.target.checked)}
                        className="accent-primary"
                      />
                      <span className="truncate">{department}</span>
                    </span>
                    {owner ? <span className="shrink-0 text-[10.5px] font-semibold text-[#929b94] dark:text-gray-400">En {owner}</span> : null}
                  </label>
                );
              })}
              {visibleDepartments.length === 0 ? (
                <p className="col-span-full px-2 py-4 text-center text-[12.5px] text-[#66736a] dark:text-gray-300">Ningún departamento coincide.</p>
              ) : null}
            </div>
            <p className="text-[11.5px] leading-relaxed text-[#66736a] dark:text-gray-300">
              Si marcas un departamento que ya está en otra zona, al guardar pasa a esta y sale de la anterior.
            </p>
          </fieldset>
        )}

        <div className="grid grid-cols-2 gap-2 pt-1">
          <GhostButton onClick={onClose}>Cancelar</GhostButton>
          <PrimaryButton type="submit" disabled={saving}>{saving ? "Guardando..." : "Guardar zona"}</PrimaryButton>
        </div>
      </form>
    </AdminModal>
  );
}
