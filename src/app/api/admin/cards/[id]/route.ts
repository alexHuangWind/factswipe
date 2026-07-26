import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db/d1";
import { cards } from "@/db/schema";
import { isAuthorizedAdminRequest, unauthorizedAdminResponse } from "@/lib/admin-auth";
import { isAllowedStatusTransition, parseAdminCardInput } from "@/lib/admin-cards";
import { isPositiveInteger, jsonError } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function readId(context: RouteContext) {
  const params = await context.params;
  const id = Number(params.id);
  return isPositiveInteger(id) ? id : null;
}

async function findCard(db: ReturnType<typeof getDb>, id: number) {
  return db.query.cards.findFirst({
    where: eq(cards.id, id),
  });
}

export async function GET(request: NextRequest, context: RouteContext) {
  const db = getDb();

  if (!isAuthorizedAdminRequest(request)) {
    return unauthorizedAdminResponse();
  }

  const id = await readId(context);

  if (!id) {
    return jsonError("id must be a positive integer");
  }

  const card = await findCard(db, id);

  if (!card) {
    return jsonError("Card not found", 404);
  }

  return NextResponse.json({ card });
}

export async function PUT(request: NextRequest, context: RouteContext) {
  const db = getDb();

  if (!isAuthorizedAdminRequest(request)) {
    return unauthorizedAdminResponse();
  }

  const id = await readId(context);

  if (!id) {
    return jsonError("id must be a positive integer");
  }

  const existing = await findCard(db, id);

  if (!existing) {
    return jsonError("Card not found", 404);
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const parsed = parseAdminCardInput(body);

  if (!parsed.ok) {
    return jsonError(parsed.error);
  }

  if (!isAllowedStatusTransition(existing.status, parsed.value.status)) {
    return jsonError("Invalid status transition", 400);
  }

  const [updated] = await db
    .update(cards)
    .set(parsed.value)
    .where(eq(cards.id, id))
    .returning();

  return NextResponse.json({ card: updated });
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const db = getDb();

  if (!isAuthorizedAdminRequest(request)) {
    return unauthorizedAdminResponse();
  }

  const id = await readId(context);

  if (!id) {
    return jsonError("id must be a positive integer");
  }

  const existing = await findCard(db, id);

  if (!existing) {
    return jsonError("Card not found", 404);
  }

  await db.delete(cards).where(eq(cards.id, id)).run();

  return NextResponse.json({ ok: true });
}
