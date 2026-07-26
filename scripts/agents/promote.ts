import { and, asc, eq } from "drizzle-orm";
import { db } from "../../src/db";
import { cards } from "../../src/db/schema";

// Publish policy (spot-check then publish): after a human spot-check confirmed
// the verified cards are well-grounded (sourced from reputable fact-checks /
// reputable news / self-declared satire), publish them spread forward across
// daily decks. The one narrow gate kept as draft is health-category
// fake/misleading — medical misinformation is the highest-harm class to get
// wrong, so it waits for explicit sign-off in /admin. Run after `agents:ingest`.
// To run STRICT instead (hold every sensitive=1 card), set STRICT_SENSITIVE=1.
const PER_DAY = 20;
const STRICT = process.env.STRICT_SENSITIVE === "1";
const DEFAULT_UNREAL_RATIO = 0.55;
const TARGET_UNREAL_RATIO = parseTargetRatio(process.env.UNREAL_RATIO);

type PromoteCard = {
  id: number;
  verdict: string;
  category: string;
  sensitive: boolean;
};

function parseTargetRatio(value: string | undefined): number {
  if (!value) return DEFAULT_UNREAL_RATIO;
  const parsed = Number(value);
  if (Number.isFinite(parsed) && parsed > 0 && parsed < 1) {
    return parsed;
  }
  console.warn(
    `Invalid UNREAL_RATIO=${value}; using default ${DEFAULT_UNREAL_RATIO}.`,
  );
  return DEFAULT_UNREAL_RATIO;
}

function holdAsDraft(card: {
  category: string;
  verdict: string;
  sensitive: boolean;
}): boolean {
  if (STRICT) return card.sensitive;
  return card.category === "health" && (card.verdict === "fake" || card.verdict === "misleading");
}

function isUnreal(card: { verdict: string }): boolean {
  return card.verdict === "fake" || card.verdict === "misleading" || card.verdict === "satire";
}

function dateString(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toLocaleDateString("en-CA");
}

// Round-robin across verdict groups so every daily deck has a mix of
// real / fake / satire / misleading instead of a block of one kind.
function interleaveByVerdict<T extends { verdict: string }>(rows: T[]): T[] {
  const buckets = new Map<string, T[]>();
  for (const row of rows) {
    const list = buckets.get(row.verdict) ?? [];
    list.push(row);
    buckets.set(row.verdict, list);
  }
  const order = ["real", "fake", "satire", "misleading"];
  const lists = [...order, ...buckets.keys()]
    .filter((v, i, a) => a.indexOf(v) === i)
    .map((v) => buckets.get(v) ?? []);
  const out: T[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const list of lists) {
      const next = list.shift();
      if (next) {
        out.push(next);
        added = true;
      }
    }
  }
  return out;
}

async function main(): Promise<void> {
  const publishedRows = await db
    .select({ id: cards.id, verdict: cards.verdict })
    .from(cards)
    .where(eq(cards.status, "published"))
    .orderBy(asc(cards.id));

  const drafts = await db
    .select({
      id: cards.id,
      verdict: cards.verdict,
      category: cards.category,
      sensitive: cards.sensitive,
    })
    .from(cards)
    .where(eq(cards.status, "draft"))
    .orderBy(asc(cards.id));

  const held = drafts.filter(holdAsDraft);
  const candidates = drafts.filter((d) => !holdAsDraft(d));
  const unrealCandidates = candidates.filter(isUnreal);
  const realCandidates = candidates.filter((d) => d.verdict === "real");
  const publishedUnreal = publishedRows.filter(isUnreal).length;
  const publishedReal = publishedRows.filter((row) => row.verdict === "real").length;
  const projectedUnreal = publishedUnreal + unrealCandidates.length;
  const allowedReal = Math.round(
    projectedUnreal * ((1 - TARGET_UNREAL_RATIO) / TARGET_UNREAL_RATIO),
  );
  const realSlots = Math.max(0, allowedReal - publishedReal);
  const realToPublish = realCandidates.slice(0, realSlots);
  const ratioHeldReal = realCandidates.slice(realToPublish.length);

  // Demote oldest already-published real cards if they exceed the ratio budget,
  // so the LIVE set actually hits the target. Non-destructive: they become draft
  // and auto-republish once enough unreal accumulates.
  const excessPublishedReal = Math.max(0, publishedReal - allowedReal);
  const demoteReal = publishedRows
    .filter((row) => row.verdict === "real")
    .slice(0, excessPublishedReal);
  for (const card of demoteReal) {
    await db.update(cards).set({ status: "draft" }).where(eq(cards.id, card.id)).run();
  }

  const publishable: PromoteCard[] = interleaveByVerdict([
    ...unrealCandidates,
    ...realToPublish,
  ]);

  // Held cards: keep as draft, surface them on today's date in /admin.
  const today = dateString(0);
  for (const card of held) {
    await db.update(cards).set({ publishDate: today }).where(eq(cards.id, card.id)).run();
  }

  // Non-sensitive: publish, ~PER_DAY per forward day starting today.
  let published = 0;
  for (let i = 0; i < publishable.length; i += 1) {
    const day = Math.floor(i / PER_DAY);
    await db
      .update(cards)
      .set({ status: "published", publishDate: dateString(day) })
      .where(eq(cards.id, publishable[i].id))
      .run();
    published += 1;
  }

  const days = Math.ceil(publishable.length / PER_DAY);
  const finalUnreal = projectedUnreal;
  const finalReal = publishedReal + realToPublish.length - demoteReal.length;
  const finalTotal = finalUnreal + finalReal;
  const finalRatio = finalTotal === 0 ? 0 : (finalUnreal / finalTotal) * 100;
  console.log(
    `Promoted ${published} cards across ${days} day(s); ${held.length} draft (health). Live unreal ${finalUnreal} / real ${finalReal}, ratio ${finalRatio.toFixed(1)}%; ${ratioHeldReal.length} new real + ${demoteReal.length} demoted real held by ratio.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
