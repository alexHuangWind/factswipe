import { and, count, desc, eq, isNull, like, ne } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db/d1";
import { cards, judgments } from "@/db/schema";
import { jsonError } from "@/lib/api";
import { toPublicCard } from "@/lib/cards";
import { getTodayDate } from "@/lib/date";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_LIMIT = 30;
const DAILY_LIMIT = 200;
const BLOCK = 10; // every group of 10 is balanced ~5:5 real vs not-real

type CardRow = typeof cards.$inferSelect;

export async function GET(request: NextRequest) {
  const userId = request.nextUrl.searchParams.get("userId")?.trim();

  if (!userId) {
    return jsonError("userId is required");
  }

  const requestedLimit = Number(request.nextUrl.searchParams.get("limit"));
  const limit =
    Number.isInteger(requestedLimit) && requestedLimit > 0
      ? requestedLimit
      : DEFAULT_LIMIT;

  const db = getDb();
  const today = getTodayDate();
  const judgedTodayRows = await db
    .select({ value: count() })
    .from(judgments)
    .where(
      and(eq(judgments.userId, userId), like(judgments.createdAt, `${today}%`)),
    );
  const judgedToday = judgedTodayRows[0]?.value ?? 0;
  const allowance = Math.max(0, DAILY_LIMIT - judgedToday);

  if (allowance === 0) {
    return NextResponse.json({
      cards: [],
      remaining: 0,
      dailyLimitReached: true,
      judgedToday,
      today,
    });
  }

  const userJudgmentJoin = and(
    eq(judgments.cardId, cards.id),
    eq(judgments.userId, userId),
  );
  const publishedUnanswered = and(
    eq(cards.status, "published"),
    isNull(judgments.id),
  );
  const take = Math.min(limit, allowance);

  // Pull the real and not-real (fake/satire/misleading) pools separately so we
  // can interleave them; otherwise one collection run clumps all-fake together.
  const pool = (realOnly: boolean) =>
    db
      .select({ card: cards })
      .from(cards)
      .leftJoin(judgments, userJudgmentJoin)
      .where(
        and(
          publishedUnanswered,
          realOnly ? eq(cards.verdict, "real") : ne(cards.verdict, "real"),
        ),
      )
      .orderBy(desc(cards.publishDate), desc(cards.id))
      .limit(take);

  const [realRows, notRealRows, remainingRows] = await Promise.all([
    pool(true),
    pool(false),
    db
      .select({ value: count() })
      .from(cards)
      .leftJoin(judgments, userJudgmentJoin)
      .where(publishedUnanswered),
  ]);

  const ordered = buildBalanced(
    realRows.map((row) => row.card),
    notRealRows.map((row) => row.card),
    take,
  );

  return NextResponse.json({
    cards: ordered.map(toPublicCard),
    remaining: Math.min(remainingRows[0]?.value ?? 0, allowance),
    dailyLimitReached: false,
    judgedToday,
    today,
  });
}

// Interleave so every block of 10 has 4–6 real cards (≈5:5), shuffled within
// the block — no long runs of all-fake or all-real. Skews only once a pool runs out.
function buildBalanced(reals: CardRow[], notReals: CardRow[], take: number): CardRow[] {
  const out: CardRow[] = [];
  let ri = 0;
  let ni = 0;

  while (out.length < take && (ri < reals.length || ni < notReals.length)) {
    const blockSize = Math.min(BLOCK, take - out.length);
    const availReal = reals.length - ri;
    const availNot = notReals.length - ni;
    const lo = Math.max(0, blockSize - availNot);
    const hi = Math.min(blockSize, availReal);
    let realInBlock = 4 + Math.floor(Math.random() * 3); // 4, 5, or 6
    realInBlock = Math.min(Math.max(realInBlock, lo), hi);

    const block: CardRow[] = [];
    for (let k = 0; k < realInBlock; k += 1) block.push(reals[ri++]);
    while (block.length < blockSize) block.push(notReals[ni++]);
    for (let k = block.length - 1; k > 0; k -= 1) {
      const j = Math.floor(Math.random() * (k + 1));
      [block[k], block[j]] = [block[j], block[k]];
    }
    out.push(...block);
  }

  return out;
}
