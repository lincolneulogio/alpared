import { ChevronDown } from "lucide-react";

import { AdminSwitch } from "@/components/admin";
import type { FaqItem } from "@/components/admin/data";
import { cn } from "@/lib/utils";
import { DeleteIconButton, EditIconButton } from "./IconActions";

type Props = {
  faq: FaqItem;
  open: boolean;
  onToggleOpen: () => void;
  onToggleActive: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export function FaqItemRow({ faq: f, open, onToggleOpen, onToggleActive, onEdit, onDelete }: Props): React.JSX.Element {
  return (
    <li className={cn("py-1", !f.active && "opacity-60")}>
      <div className="flex items-center gap-2">
        <button type="button" onClick={onToggleOpen} aria-expanded={open} className="flex min-w-0 flex-1 items-center justify-between gap-2 py-2 text-left">
          <span className="truncate text-[13.5px] font-bold">{f.question}</span>
          <ChevronDown size={15} className={cn("shrink-0 transition-transform", open && "rotate-180")} />
        </button>
        <AdminSwitch checked={f.active} onChange={onToggleActive} label={`Activar pregunta ${f.question}`} />
        <EditIconButton onClick={onEdit} label={`Editar ${f.question}`} />
        <DeleteIconButton onClick={onDelete} label={`Eliminar ${f.question}`} />
      </div>
      {open ? <p className="pb-3 pl-1 text-[12.5px] leading-relaxed text-[#475467] dark:text-gray-300">{f.answer}</p> : null}
    </li>
  );
}
