import path from "node:path";
import { runLLM } from "./lib/llm";
import {
  pipelinePath,
  readPipelineFile,
  todayString,
  writePipelineFile,
} from "./lib/pipeline";
import { categories, sourceTypes, verdicts, type PipelineItem } from "./lib/types";
import { isTrustedUrl } from "./sources";

const verifySchema = path.join(process.cwd(), "scripts/agents/schemas/verify.schema.json");

// High-precision tells that almost always leak the verdict in pre-answer text.
// Kept tight on purpose (no fake/false/joke/mock) so legitimate real-news
// headlines aren't dropped — collect.ts's prompt handles the broader neutralizing.
const LEAK_PATTERN =
  /\b(satir(e|ical)|debunk(ed|ing)?|hoax|misinformation|disinformation|snopes|politifact|lead stories|factcheck|fact[- ]?check|clickhole|the onion|reductress|babylon bee)\b/i;

type RuleResult = { ok: true; note: string } | { ok: false; note: string };

async function main(): Promise<void> {
  const inputFile = resolveInputFile();
  const input = await readPipelineFile(inputFile);
  const rulePassed = input.items
    .map((item) => ({ item, rule: runRules(item) }))
    .filter((entry) => entry.rule.ok);

  const reviews = new Map<string, any>();
  const ruleItems = rulePassed.map((entry) => entry.item);
  for (const batch of chunk(ruleItems, 12)) {
    const llmResult = await runLLM(buildPrompt(batch), verifySchema);
    for (const item of Array.isArray(llmResult.items) ? llmResult.items : []) {
      reviews.set(item.rawUrl, item);
    }
    console.log(`[verify] reviewed ${reviews.size}/${ruleItems.length}`);
  }

  const verified = rulePassed
    .map(({ item, rule }) => withLlmReview(item, rule.note, reviews.get(item.rawUrl)))
    .filter((item): item is PipelineItem => Boolean(item));

  const outputFile = await writePipelineFile("verified", input.date || todayString(), verified);
  console.log(`Collected ${input.items.length} → rules ${rulePassed.length} → LLM ${verified.length}`);
  console.log(`Verify output: ${outputFile}`);
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

function runRules(item: PipelineItem): RuleResult {
  const missing = requiredFields.filter((field) => !String(item[field] ?? "").trim());
  if (missing.length > 0) {
    return { ok: false, note: `规则失败：缺少字段 ${missing.join(", ")}` };
  }
  if (
    !verdicts.includes(item.verdict) ||
    !categories.includes(item.category) ||
    !sourceTypes.includes(item.sourceType)
  ) {
    return { ok: false, note: "规则失败：verdict、category 或 sourceType 不在枚举内" };
  }
  if (!isTrustedUrl(item.sourceUrl)) {
    return { ok: false, note: "规则失败：sourceUrl 域名不在信任清单" };
  }
  if (item.sourceType === "satire" && item.verdict !== "satire") {
    return { ok: false, note: "规则失败：satire 来源必须标 satire" };
  }
  if (item.sourceType === "news" && item.verdict !== "real") {
    return { ok: false, note: "规则失败：news 来源默认必须标 real" };
  }
  if (item.sourceType === "factcheck" && item.verdict === "real" && !hasTrueConclusion(item.evidence)) {
    return { ok: false, note: "规则失败：factcheck 标 real 时 evidence 必须含 true 结论" };
  }
  if (LEAK_PATTERN.test(`${item.title} ${item.summary}`)) {
    return { ok: false, note: "规则失败：标题/摘要泄露 verdict(含 satire/debunk/事实核查源等泄题词)" };
  }
  return { ok: true, note: "规则通过：字段、信任域名、来源类型与 verdict 一致" };
}

function buildPrompt(items: PipelineItem[]): string {
  return [
    "You are FactSwipe's verification agent. For each English training-card draft, check that the verdict label is self-consistent with the evidence, and that the card cannot be mistaken for and spread as a true claim.",
    "Mark sensitive=true when the content touches politics, health, finance, war, or public safety.",
    "For each item output: rawUrl, confidence (0-1, how confident the label+evidence are sound), sensitive (boolean), reason (one short English sentence).",
    "confidence < 0.7 means the card should be dropped (not sent to human review).",
    "Items to verify (JSON):",
    "```json",
    JSON.stringify(items, null, 2),
    "```",
  ].join("\n");
}

function withLlmReview(
  item: PipelineItem,
  ruleNote: string,
  review: any,
): PipelineItem | null {
  const confidence = Number(review?.confidence ?? 0);
  if (confidence < 0.7) {
    return null;
  }
  const reason = String(review?.reason ?? "LLM 未给出理由").replace(/\s+/g, " ").trim();
  return {
    ...item,
    confidence,
    sensitive: Boolean(review?.sensitive),
    agentNote: `${ruleNote}；LLM 置信度 ${confidence.toFixed(2)}：${reason}`,
  };
}

function resolveInputFile(): string {
  const arg = process.argv[2];
  if (!arg) {
    return pipelinePath("collected", todayString());
  }
  if (arg.endsWith(".json")) {
    return path.resolve(process.cwd(), arg);
  }
  return pipelinePath("collected", arg);
}

function hasTrueConclusion(evidence: string): boolean {
  if (/\bfalse\b|not true|incorrect|不实|虚假|错误/i.test(evidence)) {
    return false;
  }
  return /\btrue\b|mostly true|准确|属实|真实|正确/i.test(evidence);
}

const requiredFields: (keyof PipelineItem)[] = [
  "title",
  "summary",
  "verdict",
  "category",
  "difficulty",
  "sourceName",
  "sourceUrl",
  "evidence",
  "misleadingPoints",
  "tip",
  "sourceType",
  "rawUrl",
];

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
