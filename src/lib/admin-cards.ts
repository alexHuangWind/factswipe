import { categoryValues, statusValues, verdictValues } from "@/db/schema";
import type { CardStatus, Category, Verdict, cards } from "@/db/schema";
import {
  isBoolean,
  isCardStatus,
  isCategory,
  isNonEmptyString,
  isPositiveInteger,
  isVerdict,
} from "@/lib/api";
import { isDateOnly } from "@/lib/date";

export type AdminCard = typeof cards.$inferSelect;

export type AdminCardInput = {
  title: string;
  summary: string;
  imageUrl: string;
  imageCredit: string;
  verdict: Verdict;
  category: Category;
  difficulty: number;
  sourceName: string;
  sourceUrl: string;
  evidence: string;
  misleadingPoints: string;
  tip: string;
  status: CardStatus;
  sensitive: boolean;
  publishDate: string;
  agentNote: string | null;
};

type ParseResult =
  | { ok: true; value: AdminCardInput }
  | { ok: false; error: string };

export const adminVerdictValues = verdictValues;
export const adminCategoryValues = categoryValues;
export const adminStatusValues = statusValues;

function readRequiredString(payload: Record<string, unknown>, key: string) {
  const value = payload[key];

  if (!isNonEmptyString(value)) {
    return null;
  }

  return value.trim();
}

export function parseAdminCardInput(
  body: unknown,
  options: { defaultStatus?: CardStatus } = {},
): ParseResult {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Body must be an object" };
  }

  const payload = body as Record<string, unknown>;
  const title = readRequiredString(payload, "title");
  const summary = readRequiredString(payload, "summary");
  const imageUrl = readRequiredString(payload, "imageUrl");
  const imageCredit = readRequiredString(payload, "imageCredit");
  const sourceName = readRequiredString(payload, "sourceName");
  const sourceUrl = readRequiredString(payload, "sourceUrl");
  const evidence = readRequiredString(payload, "evidence");
  const misleadingPoints = readRequiredString(payload, "misleadingPoints");
  const tip = readRequiredString(payload, "tip");
  const publishDate = readRequiredString(payload, "publishDate");

  if (!title) return { ok: false, error: "title is required" };
  if (!summary) return { ok: false, error: "summary is required" };
  if (!imageUrl) return { ok: false, error: "imageUrl is required" };
  if (!imageCredit) return { ok: false, error: "imageCredit is required" };
  if (!isVerdict(payload.verdict)) {
    return { ok: false, error: "verdict is invalid" };
  }
  if (!isCategory(payload.category)) {
    return { ok: false, error: "category is invalid" };
  }
  if (
    !isPositiveInteger(payload.difficulty) ||
    payload.difficulty < 1 ||
    payload.difficulty > 5
  ) {
    return { ok: false, error: "difficulty must be an integer from 1 to 5" };
  }
  if (!sourceName) return { ok: false, error: "sourceName is required" };
  if (!sourceUrl) return { ok: false, error: "sourceUrl is required" };
  if (!evidence) return { ok: false, error: "evidence is required" };
  if (!misleadingPoints) {
    return { ok: false, error: "misleadingPoints is required" };
  }
  if (!tip) return { ok: false, error: "tip is required" };
  if (!isBoolean(payload.sensitive)) {
    return { ok: false, error: "sensitive must be boolean" };
  }
  if (!publishDate || !isDateOnly(publishDate)) {
    return { ok: false, error: "publishDate must be YYYY-MM-DD" };
  }

  const requestedStatus = options.defaultStatus ?? payload.status;

  if (!isCardStatus(requestedStatus)) {
    return { ok: false, error: "status is invalid" };
  }

  const agentNote =
    typeof payload.agentNote === "string" && payload.agentNote.trim().length > 0
      ? payload.agentNote.trim()
      : null;

  return {
    ok: true,
    value: {
      title,
      summary,
      imageUrl,
      imageCredit,
      verdict: payload.verdict,
      category: payload.category,
      difficulty: payload.difficulty,
      sourceName,
      sourceUrl,
      evidence,
      misleadingPoints,
      tip,
      status: requestedStatus,
      sensitive: payload.sensitive,
      publishDate,
      agentNote,
    },
  };
}

export function isAllowedStatusTransition(
  currentStatus: CardStatus,
  nextStatus: CardStatus,
) {
  if (currentStatus === nextStatus) {
    return true;
  }

  return (
    (currentStatus === "draft" && nextStatus === "reviewed") ||
    (currentStatus === "reviewed" && nextStatus === "published") ||
    (currentStatus === "published" && nextStatus === "draft")
  );
}

export function agentNoteSummary(agentNote: string | null) {
  if (!agentNote) {
    return "";
  }

  return agentNote.length > 48 ? `${agentNote.slice(0, 48)}...` : agentNote;
}
