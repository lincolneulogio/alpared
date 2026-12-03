import { History } from "lucide-react";

import type { AuditEntry } from "@/components/admin/data";

/** Fila del historial; `showModule` agrega la etiqueta del módulo (vista plana). */
export function AuditEntryItem({ entry, showModule }: { entry: AuditEntry; showModule: boolean }): React.JSX.Element {
  return (
    <li className="flex items-start gap-3 rounded-lg bg-[#faf8f1] p-3.5 dark:bg-muted">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white dark:bg-card">
        <History size={16} className="text-primary" />
      </span>
      <div className="min-w-0 flex-1 text-[12.5px]">
        <p>
          <strong>{entry.user}</strong>
          {showModule ? <> · <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary dark:text-[#a6d7b2]">{entry.module}</span></> : null}
        </p>
        <p className="mt-0.5 text-[#475467] dark:text-gray-300">{entry.action}</p>
        <p className="mt-0.5 text-[11.5px] text-[#929b94] dark:text-gray-300">{entry.date}</p>
      </div>
    </li>
  );
}
