import Image from "next/image";

import { AdminSwitch } from "@/components/admin";
import type { Testimonial } from "@/lib/site/types";
import { cn } from "@/lib/utils";
import { DeleteIconButton, EditIconButton } from "./IconActions";
import { Stars } from "./Stars";

type Props = {
  testimonial: Testimonial;
  busy: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export function TestimonioRow({ testimonial: t, busy, onToggle, onEdit, onDelete }: Props): React.JSX.Element {
  const meta = [t.role, t.companyName, t.country].filter(Boolean).join(" · ");
  return (
    <li className={cn("flex items-start gap-3 py-3", t.active === false && "opacity-60")}>
      <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#eef3ec] text-[12px] font-bold text-primary dark:bg-[#267747]/20 dark:text-[#a6d7b2]">
        {t.companyLogo ? (
          <Image src={t.companyLogo} alt="" fill sizes="40px" unoptimized={t.companyLogo.startsWith("https://")} className="object-cover" />
        ) : (
          t.contactName.split(" ").slice(0, 2).map((word) => word[0]).join("").toUpperCase()
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-bold">{t.contactName}</p>
        {meta ? <p className="text-[12px] text-[#66736a] dark:text-muted-foreground">{meta}</p> : null}
        <p className="mt-1 line-clamp-2 text-[12.5px] text-[#475467] dark:text-gray-300">“{t.quote}”</p>
        <Stars rating={t.rating} size={12} className="mt-1" emptyClassName="text-[#d1d5db]" />
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <AdminSwitch checked={t.active !== false} disabled={busy} label={`Mostrar testimonio de ${t.contactName}`} onChange={onToggle} />
        <EditIconButton disabled={busy} onClick={onEdit} label={`Editar testimonio de ${t.contactName}`} />
        <DeleteIconButton disabled={busy} onClick={onDelete} label={`Eliminar testimonio de ${t.contactName}`} />
      </div>
    </li>
  );
}
