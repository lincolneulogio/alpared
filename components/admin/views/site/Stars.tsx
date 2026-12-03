import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

const FILLED = "fill-[#fbbf24] text-[#fbbf24]";

type Props = {
  rating: number;
  size?: number;
  className?: string;
  /** Clases de las estrellas vacías. */
  emptyClassName?: string;
};

export function Stars({ rating, size = 13, className, emptyClassName = "text-[#d1d5db] dark:text-zinc-600" }: Props): React.JSX.Element {
  return (
    <span className={cn("flex gap-0.5", className)} aria-label={`${rating} de 5 estrellas`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} size={size} className={i < rating ? FILLED : emptyClassName} />
      ))}
    </span>
  );
}
