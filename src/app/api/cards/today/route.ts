import { and, eq, asc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db/d1";
import { cards } from "@/db/schema";
import { toPublicCard } from "@/lib/cards";
import { getTodayDate } from "@/lib/date";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  const today = getTodayDate();
  const rows = await db
    .select()
    .from(cards)
    .where(and(eq(cards.publishDate, today), eq(cards.status, "published")))
    .orderBy(asc(cards.id))
    .limit(20);

  return NextResponse.json({ cards: rows.map(toPublicCard) });
}
