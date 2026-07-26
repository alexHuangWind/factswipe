import { and, eq, inArray } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db/d1";
import { cardFeedback, cards, judgments } from "@/db/schema";
import { jsonError } from "@/lib/api";
import { toPublicCard } from "@/lib/cards";
import { getTodayDate, isDateOnly } from "@/lib/date";
import { calculateTrainingScore } from "@/lib/score";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const db = getDb();
  const dateParam = request.nextUrl.searchParams.get("date");
  const date = dateParam ?? getTodayDate();

  if (!isDateOnly(date)) {
    return jsonError("date must be YYYY-MM-DD");
  }

  const cardRows = await db
    .select()
    .from(cards)
    .where(and(eq(cards.publishDate, date), eq(cards.status, "published")));

  if (cardRows.length === 0) {
    return NextResponse.json({ entries: [] });
  }

  const cardIds = cardRows.map((card) => card.id);
  const [judgmentRows, feedbackRows] = await Promise.all([
    db.select().from(judgments).where(inArray(judgments.cardId, cardIds)),
    db.select().from(cardFeedback).where(inArray(cardFeedback.cardId, cardIds)),
  ]);

  const entries = cardRows
    .map((card) => {
      const cardJudgments = judgmentRows.filter(
        (judgment) => judgment.cardId === card.id,
      );
      const cardFeedbackRows = feedbackRows.filter(
        (feedback) => feedback.cardId === card.id,
      );
      const validAnswers = cardJudgments.filter(
        (judgment) => judgment.guess !== "skip",
      ).length;
      const skipCount = cardJudgments.filter(
        (judgment) => judgment.guess === "skip",
      ).length;
      const incorrectAnswers = cardJudgments.filter(
        (judgment) => judgment.correct === false,
      ).length;
      const positiveFeedback = cardFeedbackRows.filter(
        (feedback) => feedback.valuable,
      ).length;
      const negativeFeedback = cardFeedbackRows.length - positiveFeedback;
      const breakdown = calculateTrainingScore({
        incorrectAnswers,
        validAnswers,
        positiveFeedback,
        negativeFeedback,
        skipCount,
        publishDate: card.publishDate,
        today: date,
      });

      return {
        card: toPublicCard(card),
        score: breakdown.score,
        errorRate: breakdown.errorRate,
        attempts: cardJudgments.length,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);

  return NextResponse.json({ entries });
}
