/**
 * Espacios de imagen administrables desde Panel → Banners.
 *
 * Cada sección pública que muestra una foto tiene su propio espacio, para que
 * cambiar la imagen de una no cambie las demás. El `id` se guarda en la columna
 * `location` de `site_banners`; los cuatro primeros conservan los valores
 * históricos ("Inicio", "Catálogo", "Contacto", "Nosotros"), así que los banners
 * ya guardados siguen funcionando sin migración.
 */
export const BANNER_SLOTS = [
  { id: "Inicio", group: "Inicio", label: "Portada (carrusel si hay varios activos)" },
  { id: "Inicio · Sobre AlpaRed 1", group: "Inicio", label: "Sobre AlpaRed · foto grande" },
  { id: "Inicio · Sobre AlpaRed 2", group: "Inicio", label: "Sobre AlpaRed · foto pequeña" },

  { id: "Catálogo", group: "Catálogo", label: "Portada del catálogo" },
  { id: "Comparar", group: "Catálogo", label: "Portada del comparador" },
  { id: "Newsletter", group: "Catálogo", label: "Tarjeta de novedades (newsletter)" },

  { id: "Nosotros", group: "Nosotros", label: "Portada" },
  { id: "Nosotros · Quiénes somos", group: "Nosotros", label: "Quiénes somos" },
  { id: "Nosotros · Esencia 1", group: "Nosotros", label: "Nuestra esencia · tarjeta 1" },
  { id: "Nosotros · Esencia 2", group: "Nosotros", label: "Nuestra esencia · tarjeta 2" },
  { id: "Nosotros · Esencia 3", group: "Nosotros", label: "Nuestra esencia · tarjeta 3" },
  { id: "Nosotros · Esencia 4", group: "Nosotros", label: "Nuestra esencia · tarjeta 4" },
  { id: "Nosotros · Visítanos", group: "Nosotros", label: "Visítanos (franja inferior)" },

  { id: "Contacto", group: "Contacto", label: "Portada" },
  { id: "Contacto · Visítanos", group: "Contacto", label: "Visítanos (franja inferior)" },

  { id: "Carrito", group: "Compra", label: "Portada del carrito" },
  { id: "Checkout", group: "Compra", label: "Portada del checkout y confirmación" },
  { id: "Mi cuenta", group: "Compra", label: "Portada de Mi cuenta" },

  { id: "Preguntas frecuentes", group: "Información", label: "Portada de preguntas frecuentes" },
  { id: "Términos", group: "Información", label: "Portada de términos y condiciones" },
  { id: "Privacidad", group: "Información", label: "Portada de política de privacidad" },
] as const;

export type BannerSlotId = (typeof BANNER_SLOTS)[number]["id"];

export const BANNER_SLOT_IDS = BANNER_SLOTS.map((slot) => slot.id) as [BannerSlotId, ...BannerSlotId[]];

export const DEFAULT_SITE_IMAGE = "/images/auth-hero.jpg";

export function bannerSlotLabel(id: string): string {
  const slot = BANNER_SLOTS.find((item) => item.id === id);
  return slot ? `${slot.group} · ${slot.label}` : id;
}

type BannerLike = { location: string; image: string; order: number; active: boolean };

/** Banners activos de un espacio, ordenados. */
export function bannersForSlot<T extends BannerLike>(banners: T[], slot: BannerSlotId): T[] {
  return banners.filter((item) => item.active && item.location === slot).sort((a, b) => a.order - b.order);
}
