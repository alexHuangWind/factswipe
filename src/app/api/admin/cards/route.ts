import { and, desc, eq, type SQL } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db/d1";
import { cards } from "@/db/schema";
import { isAuthorizedAdminRequest, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { parseAdminCardInput } from "@/lib/admin-cards";
import { isBoolean, isCardStatus, isCategory, isVerdict, jsonError } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const db = getDb();

  if (!isAuthorizedAdminRequest(request)) {
    return unauthorizedAdminResponse();
  }

  const params = request.nextUrl.searchParams;
  const conditions: SQL[] = [];
  const status = params.get("status");
  const verdict = params.get("verdict");
  const category = params.get("category");
  const sensitive = params.get("sensitive");

  if (status) {
    if (!isCardStatus(status)) {
      return jsonError("status is invalid");
    }
    conditions.push(eq(cards.status, status));
  }

  if (verdict) {
    if (!isVerdict(verdict)) {
      return jsonError("verdict is invalid");
    }
    conditions.push(eq(cards.verdict, verdict));
  }

  if (category) {
    if (!isCategory(category)) {
      return jsonError("category is invalid");
    }
    conditions.push(eq(cards.category, category));
  }

  if (sensitive) {
    if (sensitive !== "true" && sensitive !== "false") {
      return jsonError("sensitive must be true or false");
    }
    conditions.push(eq(cards.sensitive, sensitive === "true"));
  }

  const query = db.select().from(cards).$dynamic();

  const rows =
    conditions.length > 0
      ? await query.where(and(...conditions)).orderBy(desc(cards.id)).limit(200)
      : await query.orderBy(desc(cards.id)).limit(200);

  return NextResponse.json({ cards: rows });
}

export async function POST(request: NextRequest) {
  const db = getDb();

  if (!isAuthorizedAdminRequest(request)) {
    return unauthorizedAdminResponse();
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const parsed = parseAdminCardInput(body, { defaultStatus: "draft" });

  if (!parsed.ok) {
    return jsonError(parsed.error);
  }

  const [created] = await db.insert(cards).values(parsed.value).returning();

  return NextResponse.json({ card: created }, { status: 201 });
}
