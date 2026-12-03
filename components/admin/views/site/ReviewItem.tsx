import Link from "next/link";
import { MessageSquareReply, Quote } from "lucide-react";

import { AdminSwitch, GhostButton } from "@/components/admin";
import { cn } from "@/lib/utils";
import { StatusPill } from "../system/StatusPill";
import { formatReviewDate, type AdminReview } from "./reviewTypes";
import { Stars } from "./Stars";

type Props = {
  review: AdminReview;
  disabled: boolean;
  onToggleVisible: () => void;
  onReply: () => void;
  onPromote: () => void;
};

export function ReviewItem({ review, disabled, onToggleVisible, onReply, onPromote }: Props): React.JSX.Element {
  return (
    <li className={cn("py-4", !review.isVisible && "opacity-70")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={`/catalogo/${encodeURIComponent(review.productSlug)}`} target="_blank" className="text-[13px] font-bold text-primary hover:underline dark:text-[#78c895]">
            {review.productName}
          </Link>
          <p className="mt-0.5 text-[12px] text-[#66736a] dark:text-muted-foreground">
            {review.customerName} · {review.customerEmail} · {formatReviewDate(review.createdAt)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusPill active={review.isVisible} activeLabel="Publicada" inactiveLabel="Oculta" />
          <AdminSwitch
            checked={review.isVisible}
            disabled={disabled}
            label={`${review.isVisible ? "Ocultar" : "Publicar"} valoración de ${review.customerName}`}
            onChange={onToggleVisible}
          />
        </div>
      </div>

      <div className="mt-2"><Stars rating={review.rating} /></div>
      <p className="mt-1.5 whitespace-pre-line text-[13px] leading-relaxed text-[#475467] dark:text-gray-300">{review.comment}</p>

      {review.reply ? (
        <div className="mt-3 rounded-lg border-l-2 border-primary bg-[#f4f6f0] px-3 py-2 dark:bg-muted">
          <p className="text-[12px] font-bold">Respuesta de AlpaRed{review.repliedAt ? <span className="ml-1 font-normal text-[#929b94]">· {formatReviewDate(review.repliedAt)}</span> : null}</p>
          <p className="mt-1 whitespace-pre-line text-[12.5px] leading-relaxed text-[#475467] dark:text-gray-300">{review.reply}</p>
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-2">
        <GhostButton className="px-3 py-1.5 text-[12px]" disabled={disabled} onClick={onReply}>
          <MessageSquareReply size={13} /> {review.reply ? "Editar respuesta" : "Responder"}
        </GhostButton>
        {review.promoted ? (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-accent/10 px-3 py-1.5 text-[12px] font-bold text-[#8a5a00] dark:text-accent">
            <Quote size={13} /> En testimonios de inicio
          </span>
        ) : (
          <GhostButton
            className="px-3 py-1.5 text-[12px]"
            disabled={disabled || !review.isVisible}
            title={review.isVisible ? undefined : "Publica la valoración para poder usarla como testimonio"}
            onClick={onPromote}
          >
            <Quote size={13} /> Usar como testimonio
          </GhostButton>
        )}
      </div>
    </li>
  );
}
