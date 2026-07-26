import { and, eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db/d1";
import { cards, judgments } from "@/db/schema";
import {
  isNonEmptyString,
  isNonNegativeInteger,
  isPositiveInteger,
  jsonError,
} from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const db = getDb();
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  if (!body || typeof body !== "object") {
    return jsonError("Body must be an object");
  }

  const payload = body as Record<string, unknown>;
  const { userId, cardId, guess, timeSpentMs } = payload;

  if (!isNonEmptyString(userId)) {
    return jsonError("userId is required");
  }

  if (!isPositiveInteger(cardId)) {
    return jsonError("cardId must be a positive integer");
  }

  if (guess !== "real" && guess !== "fake") {
    return jsonError("guess must be real or fake");
  }

  if (!isNonNegativeInteger(timeSpentMs)) {
    return jsonError("timeSpentMs must be a non-negative integer");
  }

  const card = await db.query.cards.findFirst({
    where: and(eq(cards.id, cardId), eq(cards.status, "published")),
  });

  if (!card) {
    return jsonError("Card not found", 404);
  }

  const existing = await db.query.judgments.findFirst({
    where: and(eq(judgments.userId, userId), eq(judgments.cardId, cardId)),
  });

  if (existing) {
    return jsonError("Judgment already exists", 409);
  }

  // 用户只做二元判断:real 仅当 verdict=real 才对;fake/satire/misleading 都算"不可信",猜 fake 即对
  const correct = (guess === "real") === (card.verdict === "real");

  await db
    .insert(judgments)
    .values({
      userId,
      cardId,
      guess,
      correct,
      timeSpentMs,
      viewedExplanation: true,
    })
    .run();

  return NextResponse.json({
    correct,
    verdict: card.verdict,
    evidence: card.evidence,
    misleadingPoints: card.misleadingPoints,
    tip: card.tip,
    sourceName: card.sourceName,
    sourceUrl: card.sourceUrl,
  });
}
