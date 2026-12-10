import { Paperclip } from "lucide-react";
import { cn } from "@/lib/utils";

/** Abre la captura privada del pago del cliente (enlace firmado de corta duración). */
export function PaymentReceiptLink({ orderId, className }: { orderId: string; className?: string }) {
  return (
    <a
      href={`/api/admin/orders/${encodeURIComponent(orderId)}/payment-receipt`}
      target="_blank"
      rel="noopener noreferrer"
      className={cn("inline-flex items-center gap-1 font-bold text-primary hover:underline", className)}
    >
      <Paperclip size={12} aria-hidden /> Ver captura
    </a>
  );
}
