import { and, eq, inArray } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db/d1";
import { cards } from "@/db/schema";
import { jsonError } from "@/lib/api";
import { toPublicCard } from "@/lib/cards";
import { verifyChallengeToken } from "@/lib/challenge";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Return the challenge cards WITHOUT answers (same contract as the feed),
// plus the creator's score for the comparison screen.
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const payload = verifyChallengeToken(token);
  if (!payload) {
    return jsonError("Invalid or expired challenge", 404);
  }

  const db = getDb();
  const rows = await db
    .select()
    .from(cards)
    .where(and(inArray(cards.id, payload.ids), eq(cards.status, "published")));

  const byId = new Map(rows.map((card) => [card.id, card]));
  const ordered = payload.ids
    .map((id) => byId.get(id))
    .filter((card): card is (typeof rows)[number] => Boolean(card));

  return NextResponse.json({
    cards: ordered.map(toPublicCard),
    creatorScore: payload.score,
    n: payload.n,
  });
}
