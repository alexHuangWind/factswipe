import { and, eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db/d1";
import { cards } from "@/db/schema";
import { isPositiveInteger, jsonError } from "@/lib/api";
import { verifyChallengeToken } from "@/lib/challenge";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Reveal the answer for one challenge card. Same result shape as /api/judgments
// but writes nothing — challenge play must not pollute the main feed/stats.
export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const payload = body as Record<string, unknown> | null;
  const token = payload?.token;
  const cardId = payload?.cardId;
  const guess = payload?.guess;

  if (typeof token !== "string") {
    return jsonError("token is required");
  }

  const challenge = verifyChallengeToken(token);
  if (!challenge) {
    return jsonError("Invalid challenge", 404);
  }

  if (!isPositiveInteger(cardId) || !challenge.ids.includes(cardId)) {
    return jsonError("cardId is not part of this challenge");
  }

  if (guess !== "real" && guess !== "fake") {
    return jsonError("guess must be real or fake");
  }

  const db = getDb();
  const card = await db.query.cards.findFirst({
    where: and(eq(cards.id, cardId), eq(cards.status, "published")),
  });

  if (!card) {
    return jsonError("Card not found", 404);
  }

  const correct = (guess === "real") === (card.verdict === "real");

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
