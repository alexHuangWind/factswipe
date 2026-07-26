import { NextResponse, type NextRequest } from "next/server";
import { isAdminPassword, setAdminCookie } from "@/lib/admin-auth";
import { isNonEmptyString, jsonError } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  if (!body || typeof body !== "object") {
    return jsonError("Body must be an object");
  }

  const password = (body as Record<string, unknown>).password;

  if (!isNonEmptyString(password)) {
    return jsonError("password is required");
  }

  if (!isAdminPassword(password)) {
    return jsonError("Invalid password", 401);
  }

  const response = NextResponse.json({ ok: true });
  setAdminCookie(response);
  return response;
}
