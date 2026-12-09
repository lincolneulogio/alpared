"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

let openAdminModalCount = 0;
let previousBodyPaddingRight = "";
let previousDocumentOverflow = "";

const noopSubscribe = () => () => {};

/**
 * El modal se pinta dentro de `.admin-panel` (estilos y tema del panel) pero
 * fuera del contenido: así nunca queda un <form> dentro de otro <form>, lo que
 * hacía que el navegador recargara la página al guardar.
 */
function useModalRoot(): HTMLElement | null {
  return useSyncExternalStore(
    noopSubscribe,
    () => document.querySelector<HTMLElement>(".admin-panel"),
    () => null,
  );
}

export function AdminModal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (openAdminModalCount === 0) {
      previousBodyPaddingRight = document.body.style.paddingRight;
      previousDocumentOverflow = document.documentElement.style.overflow;
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      // Solo <html>: si <body> también queda en hidden, se vuelve contenedor de
      // scroll y los elementos sticky (sidebar) saltan al inicio de la página.
      document.documentElement.style.overflow = "hidden";
      if (scrollbarWidth > 0) {
        const currentPadding = Number.parseFloat(window.getComputedStyle(document.body).paddingRight) || 0;
        document.body.style.paddingRight = `${currentPadding + scrollbarWidth}px`;
      }
    }
    openAdminModalCount += 1;

    return () => {
      openAdminModalCount = Math.max(0, openAdminModalCount - 1);
      if (openAdminModalCount === 0) {
        document.body.style.paddingRight = previousBodyPaddingRight;
        document.documentElement.style.overflow = previousDocumentOverflow;
      }
    };
  }, []);

  const root = useModalRoot();
  const dialog = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 dark:bg-black/65"
      onClick={onClose}
    >
      <div
        className={cn("flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-2xl bg-white dark:bg-card dark:border dark:border-border", wide ? "max-w-3xl" : "max-w-lg")}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#eef0ec] px-5 py-4 sm:px-6 dark:border-border">
          <h3 className="font-heading text-[18px] font-bold text-[#17251c] dark:text-white">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-lg p-1.5 text-[#66736a] hover:bg-[#f4f6f0] dark:text-gray-300 dark:hover:bg-muted"
          >
            <X size={18} />
          </button>
        </div>
        <div data-admin-modal-scroll className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6">{children}</div>
      </div>
    </div>
  );

  return root ? createPortal(dialog, root) : dialog;
}
