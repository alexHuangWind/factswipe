import { and, desc, eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db/d1";
import { cards, judgments } from "@/db/schema";
import { isNonEmptyString, jsonError } from "@/lib/api";
import { CHALLENGE_SIZE, createChallengeToken } from "@/lib/challenge";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Mint a challenge from a user's most recent judgments. Score is computed
// server-side from the user's real judgments (never trusts the client).
export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const userId = (body as Record<string, unknown> | null)?.userId;
  if (!isNonEmptyString(userId)) {
    return jsonError("userId is required");
  }

  const db = getDb();
  // Only judgments on still-published cards, so the deck the friend receives
  // (GET filters to published) exactly matches the score and n encoded here.
  const recent = await db
    .select({ cardId: judgments.cardId, correct: judgments.correct })
    .from(judgments)
    .innerJoin(cards, eq(cards.id, judgments.cardId))
    .where(and(eq(judgments.userId, userId), eq(cards.status, "published")))
    .orderBy(desc(judgments.createdAt), desc(judgments.id))
    .limit(CHALLENGE_SIZE);

  if (recent.length === 0) {
    return jsonError("No judgments yet to build a challenge", 400);
  }

  const ids = recent.map((row) => row.cardId);
  const score = recent.filter((row) => row.correct === true).length;
  const token = createChallengeToken({ v: 1, ids, score, n: ids.length, ts: Date.now() });

  if (!token) {
    return jsonError("Challenge signing is not configured", 500);
  }

  return NextResponse.json({ token, score, n: ids.length });
}
