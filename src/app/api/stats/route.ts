import { eq, inArray } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db/d1";
import { cards, judgments, type Category } from "@/db/schema";
import { isNonEmptyString, jsonError } from "@/lib/api";
import { getTodayDate } from "@/lib/date";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function previousDate(date: string): string {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() - 1);
  return value.toISOString().slice(0, 10);
}

export async function GET(request: NextRequest) {
  const db = getDb();
  const userId = request.nextUrl.searchParams.get("userId");

  if (!isNonEmptyString(userId)) {
    return jsonError("userId is required");
  }

  const userJudgments = await db
    .select()
    .from(judgments)
    .where(eq(judgments.userId, userId));

  if (userJudgments.length === 0) {
    return NextResponse.json({
      todayAccuracy: null,
      streak: 0,
      totalJudged: 0,
      weakestCategory: null,
    });
  }

  const cardIds = Array.from(
    new Set(userJudgments.map((judgment) => judgment.cardId)),
  );
  const cardRows =
    cardIds.length > 0
      ? await db.select().from(cards).where(inArray(cards.id, cardIds))
      : [];
  const cardById = new Map(cardRows.map((card) => [card.id, card]));
  const today = getTodayDate();
  const validJudgments = userJudgments.filter(
    (judgment) => judgment.guess !== "skip",
  );
  const todayValidJudgments = validJudgments.filter((judgment) =>
    judgment.createdAt.startsWith(today),
  );
  const todayCorrect = todayValidJudgments.filter(
    (judgment) => judgment.correct,
  ).length;
  const todayAccuracy =
    todayValidJudgments.length > 0
      ? todayCorrect / todayValidJudgments.length
      : null;

  const judgedDates = new Set(
    userJudgments.map((judgment) => judgment.createdAt.slice(0, 10)),
  );
  let streak = 0;
  let cursor = today;

  while (judgedDates.has(cursor)) {
    streak += 1;
    cursor = previousDate(cursor);
  }

  const categoryStats = new Map<
    Category,
    { correct: number; total: number }
  >();

  for (const judgment of validJudgments) {
    const card = cardById.get(judgment.cardId);

    if (!card) {
      continue;
    }

    const current = categoryStats.get(card.category) ?? {
      correct: 0,
      total: 0,
    };

    categoryStats.set(card.category, {
      correct: current.correct + (judgment.correct ? 1 : 0),
      total: current.total + 1,
    });
  }

  let weakestCategory: Category | null = null;
  let weakestAccuracy = Number.POSITIVE_INFINITY;

  for (const [category, stats] of categoryStats.entries()) {
    const accuracy = stats.correct / stats.total;

    if (accuracy < weakestAccuracy) {
      weakestAccuracy = accuracy;
      weakestCategory = category;
    }
  }

  return NextResponse.json({
    todayAccuracy,
    streak,
    totalJudged: validJudgments.length,
    weakestCategory,
  });
}
