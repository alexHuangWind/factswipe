import { NextResponse } from "next/server";
import {
  categoryValues,
  guessValues,
  statusValues,
  verdictValues,
  type Category,
  type Guess,
  type CardStatus,
  type Verdict,
} from "@/db/schema";

export function jsonError(message: string, status = 400): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function isPositiveInteger(value: unknown): value is number {
  return Number.isInteger(value) && Number(value) > 0;
}

export function isNonNegativeInteger(value: unknown): value is number {
  return Number.isInteger(value) && Number(value) >= 0;
}

export function isBoolean(value: unknown): value is boolean {
  return typeof value === "boolean";
}

export function isGuess(value: unknown): value is Guess {
  return (
    typeof value === "string" && guessValues.includes(value as Guess)
  );
}

export function isVerdict(value: unknown): value is Verdict {
  return (
    typeof value === "string" && verdictValues.includes(value as Verdict)
  );
}

export function isCategory(value: unknown): value is Category {
  return (
    typeof value === "string" && categoryValues.includes(value as Category)
  );
}

export function isCardStatus(value: unknown): value is CardStatus {
  return (
    typeof value === "string" && statusValues.includes(value as CardStatus)
  );
}
