import type { cards } from "@/db/schema";

type CardRow = typeof cards.$inferSelect;

export function toPublicCard(card: CardRow) {
  return {
    id: card.id,
    title: card.title,
    summary: card.summary,
    imageUrl: card.imageUrl,
    imageCredit: card.imageCredit,
    category: card.category,
    difficulty: card.difficulty,
    sensitive: card.sensitive,
    publishDate: card.publishDate,
  };
}

