import path from "node:path";
import { db } from "../../src/db/local";
import { cards } from "../../src/db/schema";
import { runLLM } from "./lib/llm";
import { todayString, writePipelineFile } from "./lib/pipeline";
import { fetchRss } from "./lib/rss";
import {
  categories,
  imageMotifs,
  verdicts,
  type Category,
  type ImageMotif,
  type PipelineItem,
  type RssItem,
} from "./lib/types";
import { sources, type AgentSource } from "./sources";

const collectSchema = path.join(process.cwd(), "scripts/agents/schemas/collect.schema.json");

// Rewrite each RSS item in one LLM call per small batch to keep prompts and
// structured outputs reliable. Bigger batches risk truncated JSON.
const BATCH_SIZE = 8;

async function main(): Promise<void> {
  const date = todayString();
  const collected: PipelineItem[] = [];
  const seen = new Set<string>();

  // Skip items already in the DB BEFORE spending any LLM calls — this makes
  // frequent (every-few-hours) runs cheap: only genuinely new headlines are
  // rewritten. Without this, each run re-rewrites the same ~200 items.
  const known = await loadKnownUrls();

  for (const source of sources) {
    try {
      const fetched = (await fetchRss(source.feedUrl)).slice(0, source.maxItems);
      const rawItems = fetched.filter((item) => item.link && !known.has(item.link));
      const skipped = fetched.length - rawItems.length;
      if (rawItems.length === 0) {
        console.warn(`[collect] ${source.name}: nothing new (${skipped} known)`);
        continue;
      }
      const before = collected.length;
      for (const batch of chunk(rawItems, BATCH_SIZE)) {
        const items = await collectSource(source, batch);
        for (const item of items) {
          if (seen.has(item.rawUrl)) continue;
          seen.add(item.rawUrl);
          collected.push(item);
        }
      }
      console.log(`[collect] ${source.name}: +${collected.length - before}`);
    } catch (error) {
      console.warn(`[collect] skip ${source.name}: ${formatError(error)}`);
    }
  }

  const file = await writePipelineFile("collected", date, collected);
  console.log(`Collected ${collected.length} items → ${file}`);
}

async function loadKnownUrls(): Promise<Set<string>> {
  try {
    const rows = await db.select({ sourceUrl: cards.sourceUrl }).from(cards);
    return new Set(rows.map((r) => r.sourceUrl));
  } catch {
    return new Set();
  }
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

async function collectSource(source: AgentSource, rawItems: RssItem[]): Promise<PipelineItem[]> {
  const prompt = buildPrompt(source, rawItems);
  const result = await runLLM(prompt, collectSchema);
  const drafts: any[] = Array.isArray(result.items) ? result.items : [];

  return drafts
    .map((draft: any, index: number) => normalizeDraft(source, rawItems, draft, index))
    .filter((item): item is PipelineItem => Boolean(item));
}

function buildPrompt(source: AgentSource, rawItems: RssItem[]): string {
  const items = rawItems.map((item) => ({
    sourceName: source.name,
    sourceType: source.type,
    title: item.title,
    link: item.link,
    pubDate: item.pubDate ?? "",
    description: item.description ?? "",
  }));

  return [
    "You are FactSwipe's collection agent. Rewrite each raw RSS item into an English real-vs-fake news training card draft.",
    "Write ALL fields in natural English for a Western audience. Do not invent facts beyond the source item.",
    "For each input item you keep, output: rawUrl (echo the item's link), title, summary, verdictCandidate, category, difficulty, imageKeywords, imageMotif, misleadingPoints, tip, evidence.",
    "verdictCandidate must be one of real/fake/satire/misleading. category must be one of: politics, tech, entertainment, finance, health, history, ai_image, society, science. difficulty is an integer 1-5.",
    "imageKeywords must be 2-3 short English visual keywords for a non-photoreal editorial SVG illustration, such as election, ballot box, vaccine, syringe, stock market, chart.",
    `imageMotif must be the single best matching value from: ${imageMotifs.join(", ")}.`,
    "Rules by source type:",
    "- news source: treat as real (a genuine, sourced report). misleadingPoints should teach what makes it look trustworthy / how to verify it.",
    "- satire source: must be satire. Explain the satirical signals a reader can spot.",
    "- factcheck source: derive the verdict from the fact-check conclusion (false/unproven claims => fake; missing-context/half-true => misleading; confirmed-true => real) and put that conclusion into evidence.",
    "Curation for real/news items — quality over quantity:",
    "- Strongly favor real stories that are surprising, counterintuitive, or genuinely hard to believe — 'stranger than fiction' true events and fascinating little-known facts. The best real card is one a player could plausibly mistake for fake.",
    "- SKIP mundane, routine, or predictable real news (ordinary politics/sports/market/weather updates): omit that item entirely from your output instead of making a card. Always keep satire and fact-check items.",
    "- For a surprising true fact or piece of obscure knowledge, state the astonishing fact plainly in the summary; use misleadingPoints/tip to explain why it sounds fake yet is real and how to verify it.",
    "CRITICAL — title and summary are shown to the user BEFORE they judge, so they must NOT reveal whether the item is real or fake:",
    "- Never put any of these in the title or summary: satire, satirical, joke, parody, spoof, hoax, fake, false, debunk, misleading, mislabeled, fabricated, doctored, 'out of context', 'not true', misinformation, disinformation, fact-check.",
    "- Never name a fact-checking organization or satire outlet in the title or summary (e.g. Snopes, PolitiFact, Lead Stories, FactCheck, ClickHole, The Onion, Reductress, Babylon Bee).",
    "- Never phrase the title as a debunk or negation ('X did not…', '…was not real', 'No, …', 'False claim that…'). Write a plain headline stating the claim or event itself.",
    "- For satire items, write the headline completely deadpan, as if a straight outlet ran it — never hint that it is a joke.",
    "- Present fake/misleading claims neutrally, exactly as they originally circulated ('A viral post says…', 'A video appears to show…', 'Reports claim…'), so the user has to decide for themselves.",
    "- Put ALL debunk / satire / fact-check-source information into evidence, misleadingPoints and tip ONLY — those fields are shown after the user answers.",
    "summary = 1-2 concise sentences, max ~180 characters, no trailing cut-off.",
    "misleadingPoints = why people get fooled; tip = a concrete verification technique; evidence = what supports the verdict (cite the source's conclusion).",
    "Raw items JSON:",
    "```json",
    JSON.stringify(items, null, 2),
    "```",
  ].join("\n");
}

function normalizeDraft(
  source: AgentSource,
  rawItems: RssItem[],
  draft: any,
  index: number,
): PipelineItem | null {
  const raw = rawItems.find((item) => item.link === draft.rawUrl) ?? rawItems[index];
  if (!raw) return null;

  const verdict = verdicts.includes(draft.verdictCandidate) ? draft.verdictCandidate : fallbackVerdict(source);
  const category = categories.includes(draft.category) ? draft.category : "society";
  const difficulty = Number.isInteger(draft.difficulty)
    ? Math.min(5, Math.max(1, draft.difficulty))
    : 3;

  return {
    title: clean(draft.title || raw.title),
    summary: clean(draft.summary || raw.description || raw.title),
    verdict,
    category,
    difficulty,
    imageKeywords: normalizeKeywords(draft.imageKeywords, draft.title || raw.title, category),
    imageMotif: imageMotifs.includes(draft.imageMotif) ? draft.imageMotif : fallbackMotif(category),
    sourceName: source.name,
    sourceUrl: raw.link,
    evidence: clean(draft.evidence),
    misleadingPoints: clean(draft.misleadingPoints),
    tip: clean(draft.tip),
    sourceType: source.type,
    rawUrl: raw.link,
    sensitive: false,
  };
}

function fallbackVerdict(source: AgentSource): PipelineItem["verdict"] {
  if (source.type === "satire") return "satire";
  if (source.type === "news") return "real";
  return "misleading";
}

function fallbackMotif(category: Category): ImageMotif {
  const byCategory: Record<Category, ImageMotif> = {
    politics: "government",
    tech: "screen",
    entertainment: "film",
    finance: "chart",
    health: "hospital",
    history: "book",
    ai_image: "ai_chip",
    society: "crowd",
    science: "globe",
  };
  return byCategory[category];
}

function normalizeKeywords(value: unknown, title: string, category: Category): string[] {
  const fromLlm = Array.isArray(value) ? value.map(cleanKeyword).filter(Boolean) : [];
  const keywords = fromLlm.length >= 2 ? fromLlm : titleKeywords(title, category);
  return [...new Set(keywords)].slice(0, 3);
}

function titleKeywords(title: string, category: Category): string[] {
  const words = clean(title)
    .toLowerCase()
    .match(/[a-z][a-z-]{3,}/g) ?? [];
  const stop = new Set(["news", "says", "will", "with", "from", "after", "over", "into"]);
  const picked = words.filter((word) => !stop.has(word)).slice(0, 3);
  const fallback: Record<Category, string[]> = {
    politics: ["government", "vote"],
    tech: ["technology", "screen"],
    entertainment: ["film", "media"],
    finance: ["market", "chart"],
    health: ["health", "hospital"],
    history: ["history", "archive"],
    ai_image: ["ai image", "screen"],
    society: ["public", "crowd"],
    science: ["science", "globe"],
  };
  return picked.length >= 2 ? picked : fallback[category];
}

function cleanKeyword(value: unknown): string {
  return clean(value).toLowerCase().replace(/[^a-z0-9 -]/g, "").slice(0, 28).trim();
}

function clean(value: unknown): string {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function formatError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
