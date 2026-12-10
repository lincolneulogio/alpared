import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { AdminCard } from "@/components/admin";
import { useAdminOrderActions } from "../useAdminOrders";
import type { AccountOrder } from "@/lib/store/account-store";

export function InternalNotesCard({ order }: { order: AccountOrder }) {
  const { updateOrderNotes } = useAdminOrderActions();
  const [notes, setNotes] = useState("");
  const [notesSaved, setNotesSaved] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);

  useEffect(() => {
    setNotes(order.internalNotes ?? "");
    setNotesSaved(false);
  }, [order.id, order.internalNotes]);

  const saveNotes = async () => {
    setSavingNotes(true);
    try {
      await updateOrderNotes(order.id, notes);
      setNotesSaved(true);
      toast.success("Observación guardada");
      window.setTimeout(() => setNotesSaved(false), 2000);
    } catch {
      toast.error("No se pudo guardar la observación");
    } finally {
      setSavingNotes(false);
    }
  };

  return (
    <AdminCard title="Observaciones internas">
      <textarea rows={3} maxLength={5000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ej. Cliente pidió entrega por la mañana..." className="w-full resize-none rounded-lg border border-[#e5e8e3] bg-white px-3 py-2.5 text-[13px] focus:border-primary focus:outline-none dark:border-border dark:bg-input dark:text-foreground dark:placeholder:text-muted-foreground dark:focus:border-ring" />
      <div className="mt-2 flex items-center justify-between gap-2">
        <p className="text-[12px] text-[#66736a] dark:text-gray-300">Solo visibles para el equipo.</p>
        <button
          type="button"
          onClick={() => void saveNotes()}
          disabled={savingNotes}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 text-[12.5px] font-bold text-white shadow-sm transition-colors hover:bg-primary-hover disabled:cursor-wait disabled:opacity-60"
        >
          <Save size={13} />
          {savingNotes ? "Guardando…" : notesSaved ? "¡Guardada!" : "Guardar nota"}
        </button>
      </div>
    </AdminCard>
  );
}
