import { Box, Info, Newspaper, Tag, type LucideIcon } from "lucide-react";
import type { NotificationType } from "./data";

export const TYPE_META: Record<NotificationType, { icon: LucideIcon; bg: string }> = {
  pedidos: { icon: Box, bg: "bg-[#eef3ec] text-primary" },
  promociones: { icon: Tag, bg: "bg-pink-100 text-pink-600" },
  novedades: { icon: Newspaper, bg: "bg-amber-100 text-amber-600" },
  fundo: { icon: Newspaper, bg: "bg-green-100 text-green-700" },
  sistema: { icon: Info, bg: "bg-indigo-100 text-indigo-600" },
};
