import {
  Award,
  HeartPulse,
  Leaf,
  Mountain,
  ShieldCheck,
  Sprout,
  type LucideIcon,
} from "lucide-react";


/* ─── Hero ───────────────────────────────────────────────────── */
export interface OvinosTrustItem {
  icon: LucideIcon;
  title: string;
  subtitle: string;
}

export const OVINOS_TRUST_ITEMS: OvinosTrustItem[] = [
  { icon: ShieldCheck, title: "Disponibilidad", subtitle: "confirmada antes del pago" },
  { icon: Award, title: "Ficha detallada", subtitle: "raza y características" },
  { icon: Mountain, title: "Origen andino", subtitle: "proveedores de la sierra" },
  { icon: Leaf, title: "Flete incluido", subtitle: "a todo el Perú" },
];

/* ─── Razas ──────────────────────────────────────────────────── */
export interface OvinoBreed {
  id: string;
  name: string;
  tagline: string;
  description: string;
  traits: string[];
  imageSrc: string;
  href: string;
}

const IMG = "/images/auth-hero.jpg";

export const OVINO_BREEDS: OvinoBreed[] = [
  {
    id: "corriedale",
    name: "Corriedale",
    tagline: "Doble propósito",
    description:
      "Raza rústica y versátil, de buena producción de carne y alta fertilidad.",
    traits: ["Buena producción de carne", "Alta fertilidad", "Adaptada a la altura"],
    imageSrc: IMG,
    href: "/catalogo?categoria=ovinos",
  },
  {
    id: "hampshire",
    name: "Hampshire Down",
    tagline: "Línea carne",
    description:
      "Raza orientada a la producción de carne, de crecimiento rápido y buena conformación.",
    traits: ["Ganancia diaria superior", "Buena conformación", "Ideal para cruces"],
    imageSrc: IMG,
    href: "/catalogo?categoria=ovinos",
  },
  {
    id: "reproductores",
    name: "Reproductores selectos",
    tagline: "Pedigree",
    description:
      "Machos y hembras para mejorar tu hato. Revisa su información de registro y sanidad en la ficha o pídenosla antes de comprar.",
    traits: ["Según disponibilidad", "Ficha por ejemplar", "Asesoría incluida"],
    imageSrc: IMG,
    href: "/catalogo?categoria=ovinos",
  },
];

/* ─── Manejo ─────────────────────────────────────────────────── */
export interface OvinoFeature {
  icon: LucideIcon;
  title: string;
  subtitle: string;
}

export const OVINO_FEATURES: OvinoFeature[] = [
  { icon: Sprout, title: "Ficha por ejemplar", subtitle: "Raza, características, fotos y especificaciones." },
  { icon: HeartPulse, title: "Certificados en la ficha", subtitle: "Cuando el ejemplar los tiene, puedes descargarlos." },
  { icon: Award, title: "Asesoría genética", subtitle: "Te orientamos según tu objetivo: carne, reproducción o mejora genética." },
  { icon: Leaf, title: "Disponibilidad confirmada", subtitle: "Verificamos con el proveedor antes de cobrarte." },
];


