import { eq } from "drizzle-orm";
import path from "node:path";
import { db } from "../../src/db";
import { cards } from "../../src/db/schema";
import { pipelinePath, readPipelineFile, todayString } from "./lib/pipeline";
import type { PipelineItem } from "./lib/types";

type IngestReport = {
  inserted: number;
  skipped: number;
};

async function main(): Promise<void> {
  const input = await readPipelineFile(resolveInputFile());
  const report: IngestReport = { inserted: 0, skipped: 0 };
  const publishDate = tomorrowString();

  for (const item of input.items) {
    if (await sourceExists(item.sourceUrl)) {
      report.skipped += 1;
      continue;
    }
    await insertDraft(item, publishDate);
    report.inserted += 1;
  }

  console.log(`Ingested ${report.inserted} drafts, skipped ${report.skipped} (duplicates)`);
}

async function sourceExists(sourceUrl: string): Promise<boolean> {
  const existing = await db
    .select({ id: cards.id })
    .from(cards)
    .where(eq(cards.sourceUrl, sourceUrl))
    .limit(1);
  return existing.length > 0;
}

async function insertDraft(item: PipelineItem, publishDate: string): Promise<void> {
  const imageUrl = requireText(item.imageUrl, "imageUrl");
  await db.insert(cards).values({
    title: item.title,
    summary: item.summary,
    imageUrl,
    imageCredit: "Training illustration, not news evidence",
    verdict: item.verdict,
    category: item.category,
    difficulty: clampDifficulty(item.difficulty),
    sourceName: item.sourceName,
    sourceUrl: item.sourceUrl,
    evidence: item.evidence,
    misleadingPoints: item.misleadingPoints,
    tip: item.tip,
    status: "draft",
    sensitive: Boolean(item.sensitive),
    publishDate,
    agentNote: item.agentNote || "Verification note missing.",
  });
}

function resolveInputFile(): string {
  const arg = process.argv[2];
  if (!arg) {
    return pipelinePath("verified", todayString());
  }
  if (arg.endsWith(".json")) {
    return path.resolve(process.cwd(), arg);
  }
  return pipelinePath("verified", arg);
}

function tomorrowString(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toLocaleDateString("en-CA");
}

function clampDifficulty(value: number): number {
  return Math.min(5, Math.max(1, Math.round(value)));
}

function requireText(value: unknown, field: string): string {
  const text = String(value ?? "").trim();
  if (!text) {
    throw new Error(`Cannot ingest item without ${field}`);
  }
  return text;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
