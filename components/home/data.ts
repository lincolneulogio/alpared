import type { LucideIcon } from "lucide-react";

export interface NavLink {
  label: string;
  href: string;
}

export const NAV_LINKS: NavLink[] = [
  { label: "Inicio", href: "/" },
  { label: "Catálogo", href: "/catalogo" },
  { label: "Nosotros", href: "/nosotros" },
  { label: "Contacto", href: "/contacto" },
];

export interface Category {
  id: string;
  label: string;
  description: string;
  href: string;
  imageSrc: string;
  icon: LucideIcon;
}

export type ProductBadge = "disponible" | "bajo-pedido" | "agotado";

export interface Product {
  id: string;
  name: string;
  price: string;
  minOrderQuantity?: number;
  unit?: string;
  badge?: ProductBadge;
  badgeLabel?: string;
  imageSrc: string;
  href: string;
}
