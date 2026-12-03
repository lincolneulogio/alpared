import {
  Award,
  HeartPulse,
  Layers,
  Mountain,
  ShieldCheck,
  Sprout,
  type LucideIcon,
} from "lucide-react";


/* ─── Hero ───────────────────────────────────────────────────── */
export interface CamelidosTrustItem {
  icon: LucideIcon;
  title: string;
  subtitle: string;
}

export const CAMELIDOS_TRUST_ITEMS: CamelidosTrustItem[] = [
  { icon: ShieldCheck, title: "Disponibilidad", subtitle: "confirmada antes del pago" },
  { icon: Award, title: "Ficha detallada", subtitle: "raza y características" },
  { icon: Mountain, title: "Origen andino", subtitle: "proveedores de la sierra" },
  { icon: Layers, title: "Flete incluido", subtitle: "a todo el Perú" },
];

/* ─── Líneas ─────────────────────────────────────────────────── */
export interface CamelidoBreed {
  id: string;
  name: string;
  tagline: string;
  description: string;
  traits: string[];
  imageSrc: string;
  href: string;
}

const IMG = "/images/auth-hero.jpg";

export const CAMELIDO_BREEDS: CamelidoBreed[] = [
  {
    id: "huacaya",
    name: "Alpaca Huacaya",
    tagline: "La más difundida",
    description:
      "La alpaca más difundida de los Andes: robusta, de gran adaptación a la puna y buena fertilidad.",
    traits: ["Adaptada a la altura", "Buena fertilidad", "Colores enteros y manchados"],
    imageSrc: IMG,
    href: "/catalogo?categoria=camelidos",
  },
  {
    id: "suri",
    name: "Alpaca Suri",
    tagline: "Raza selecta",
    description:
      "Menos común y muy apreciada por los criadores, ideal para mejorar la genética de tu hato.",
    traits: ["Raza selecta", "Ideal para mejora genética", "Ficha por ejemplar"],
    imageSrc: IMG,
    href: "/catalogo?categoria=camelidos",
  },
];

/* ─── Manejo ─────────────────────────────────────────────────── */
export interface CamelidoFeature {
  icon: LucideIcon;
  title: string;
  subtitle: string;
}

export const CAMELIDO_FEATURES: CamelidoFeature[] = [
  { icon: Sprout, title: "Ficha por ejemplar", subtitle: "Raza, características, fotos y especificaciones." },
  { icon: HeartPulse, title: "Certificados en la ficha", subtitle: "Cuando el ejemplar los tiene, puedes descargarlos." },
  { icon: Award, title: "Asesoría", subtitle: "Te ayudamos a elegir según tu objetivo: reproducción, crianza o mejora genética." },
  { icon: Layers, title: "Disponibilidad confirmada", subtitle: "Verificamos con el proveedor antes de cobrarte." },
];


