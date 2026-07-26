import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { jsonError } from "@/lib/api";

export const ADMIN_COOKIE_NAME = "factswipe_admin";

const sessionPayload = "admin:v1";

// No fallback default: if ADMIN_PASSWORD is unset/empty the admin panel is
// locked (login impossible) rather than silently reverting to a guessable
// default. Set it via `wrangler secret put ADMIN_PASSWORD` (prod) or .env.local (dev).
function getAdminPassword(): string | null {
  const value = process.env.ADMIN_PASSWORD;
  return typeof value === "string" && value.length > 0 ? value : null;
}

function sign(secret: string, payload: string) {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export function createAdminSessionToken() {
  const secret = getAdminPassword();
  if (!secret) {
    throw new Error("ADMIN_PASSWORD is not configured");
  }
  return `${sessionPayload}.${sign(secret, sessionPayload)}`;
}

export function verifyAdminSessionToken(token: string | undefined) {
  const secret = getAdminPassword();
  if (!secret || !token) {
    return false;
  }

  const [payload, signature] = token.split(".");

  if (payload !== sessionPayload || !signature) {
    return false;
  }

  const expected = sign(secret, payload);
  const signatureBuffer = Buffer.from(signature, "hex");
  const expectedBuffer = Buffer.from(expected, "hex");

  if (signatureBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(signatureBuffer, expectedBuffer);
}

export function isAdminPassword(value: string) {
  const secret = getAdminPassword();
  if (!secret) {
    return false;
  }
  return value === secret;
}

export function isAuthorizedAdminRequest(request: NextRequest) {
  return verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value);
}

export async function hasAdminSession() {
  const cookieStore = await cookies();
  return verifyAdminSessionToken(cookieStore.get(ADMIN_COOKIE_NAME)?.value);
}

export function unauthorizedAdminResponse() {
  return jsonError("Unauthorized", 401);
}

export function setAdminCookie(response: NextResponse) {
  response.cookies.set(ADMIN_COOKIE_NAME, createAdminSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
}
