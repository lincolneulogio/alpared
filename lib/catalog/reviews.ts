import "server-only";

import { and, avg, count, desc, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { productReviews } from "@/lib/db/schema/catalog";
import { user } from "@/lib/db/schema/auth";

export interface PublicProductReview {
  id: string;
  name: string;
  date: string;
  rating: number;
  text: string;
  reply: { text: string; date: string } | null;
}

export interface ProductReviewData {
  reviews: PublicProductReview[];
  reviewCount: number;
  averageRating: number | null;
}

export function anonymizeName(name: string): string {
  const [firstName, ...rest] = name.trim().split(/\s+/).filter(Boolean);
  if (!firstName) return "Cliente verificado";
  return rest[0] ? `${firstName} ${rest[0][0]}.` : firstName;
}

const formatDate = (date: Date) => new Intl.DateTimeFormat("es-PE", { dateStyle: "medium" }).format(date);

export async function getProductReviewData(productId: string): Promise<ProductReviewData> {
  const visibleForProduct = and(eq(productReviews.productId, productId), eq(productReviews.isVisible, true));
  const [rows, [summary]] = await Promise.all([
    db.select({
      id: productReviews.id,
      name: user.name,
      date: productReviews.createdAt,
      rating: productReviews.rating,
      text: productReviews.comment,
      reply: productReviews.adminReply,
      repliedAt: productReviews.adminRepliedAt,
    })
      .from(productReviews)
      .innerJoin(user, eq(productReviews.userId, user.id))
      .where(visibleForProduct)
      .orderBy(desc(productReviews.createdAt))
      .limit(50),
    db.select({
      reviewCount: count(productReviews.id),
      averageRating: avg(productReviews.rating),
    }).from(productReviews).where(visibleForProduct),
  ]);

  const reviewCount = Number(summary?.reviewCount ?? 0);
  return {
    reviews: rows.map((review) => ({
      id: review.id,
      name: anonymizeName(review.name),
      date: formatDate(review.date),
      rating: review.rating,
      text: review.text,
      reply: review.reply ? { text: review.reply, date: formatDate(review.repliedAt ?? review.date) } : null,
    })),
    reviewCount,
    averageRating: reviewCount > 0 ? Number(summary?.averageRating) : null,
  };
}
