export type AdminReview = {
  id: string;
  rating: number;
  comment: string;
  isVisible: boolean;
  reply: string | null;
  repliedAt: string | null;
  createdAt: string;
  productName: string;
  productSlug: string;
  customerName: string;
  customerEmail: string;
  promoted: boolean;
};

export type ReviewFilter = "todas" | "publicadas" | "ocultas" | "sin-respuesta";

export const REVIEW_FILTERS: { id: ReviewFilter; label: string }[] = [
  { id: "todas", label: "Todas" },
  { id: "sin-respuesta", label: "Sin responder" },
  { id: "publicadas", label: "Publicadas" },
  { id: "ocultas", label: "Ocultas" },
];

export const formatReviewDate = (value: string): string => new Intl.DateTimeFormat("es-PE", { dateStyle: "medium" }).format(new Date(value));

export function matchesFilter(review: AdminReview, filter: ReviewFilter): boolean {
  switch (filter) {
    case "publicadas": return review.isVisible;
    case "ocultas": return !review.isVisible;
    case "sin-respuesta": return !review.reply;
    default: return true;
  }
}
