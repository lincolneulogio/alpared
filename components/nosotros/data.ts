import {
  Dna,
  HandCoins,
  HeartHandshake,
  Leaf,
  Mountain,
  ScrollText,
  Sprout,
  Users,
  type LucideIcon,
} from "lucide-react";

/* ─── Diferenciales ──────────────────────────────────────────── */
export interface AboutValue {
  icon: LucideIcon;
  title: string;
  subtitle: string;
}

export const ABOUT_VALUES: AboutValue[] = [
  { icon: Mountain, title: "Origen andino", subtitle: "Proveedores seleccionados de los Andes." },
  { icon: Leaf, title: "Compra segura", subtitle: "Pagas cuando confirmamos tu pedido." },
  { icon: HeartHandshake, title: "Bienestar animal", subtitle: "Pedimos manejo responsable a nuestros proveedores." },
  { icon: Users, title: "Flete incluido", subtitle: "Envíos a todo el Perú." },
];

/* ─── Esencia ────────────────────────────────────────────────── */
export interface EssenceCard {
  icon: LucideIcon;
  title: string;
  subtitle: string;
}

export const ESSENCE_CARDS: EssenceCard[] = [
  { icon: Sprout, title: "Catálogo claro", subtitle: "Precios finales con flete, fichas y fotos de cada ejemplar." },
  { icon: Dna, title: "Proveedores seleccionados", subtitle: "Elegimos con quién trabajar y verificamos cada pedido." },
  { icon: Leaf, title: "Ovinos y camélidos", subtitle: "Ejemplares seleccionados para reproducción y crianza." },
  { icon: HandCoins, title: "Compra segura", subtitle: "Pagas solo cuando confirmamos la disponibilidad." },
];

/* ─── Historia (línea de tiempo) ─────────────────────────────── */
export interface Milestone {
  year: string;
  title: string;
  text: string;
}

export const MILESTONES: Milestone[] = [
  { year: "01", title: "Seleccionamos", text: "Publicamos cada ejemplar con su ficha, fotos y precio final con flete incluido." },
  { year: "02", title: "Confirmamos", text: "Verificamos con el proveedor la disponibilidad y el total antes de pedirte el pago." },
  { year: "03", title: "Entregamos", text: "Con tu pago confirmado compramos al proveedor y enviamos con flete incluido." },
];

/* ─── Compromiso ─────────────────────────────────────────────── */
export const COMMITMENT_ICON: LucideIcon = ScrollText;
