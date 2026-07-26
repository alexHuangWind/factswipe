import { eq, sql } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db/d1";
import { cardFeedback, cards } from "@/db/schema";
import {
  isBoolean,
  isNonEmptyString,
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
  const { userId, cardId, valuable } = payload;

  if (!isNonEmptyString(userId)) {
    return jsonError("userId is required");
  }

  if (!isPositiveInteger(cardId)) {
    return jsonError("cardId must be a positive integer");
  }

  if (!isBoolean(valuable)) {
    return jsonError("valuable must be a boolean");
  }

  const card = await db.query.cards.findFirst({
    where: eq(cards.id, cardId),
  });

  if (!card) {
    return jsonError("Card not found", 404);
  }

  await db
    .insert(cardFeedback)
    .values({ userId, cardId, valuable })
    .onConflictDoUpdate({
      target: [cardFeedback.userId, cardFeedback.cardId],
      set: {
        valuable,
        createdAt: sql`CURRENT_TIMESTAMP`,
      },
    })
    .run();

  return NextResponse.json({ ok: true });
}
