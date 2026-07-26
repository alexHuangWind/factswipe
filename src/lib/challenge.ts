import { createHmac, timingSafeEqual } from "node:crypto";

// Stateless, signed challenge links: the whole challenge (card ids + creator
// score) lives in the URL token, HMAC-signed so it can't be tampered with.
// No DB table. Requires CHALLENGE_SECRET; if unset, minting/verifying fails closed.

export const CHALLENGE_SIZE = 10;

export type ChallengePayload = {
  v: number;
  ids: number[];
  score: number;
  n: number;
  ts: number;
};

function getSecret(): string | null {
  const value = process.env.CHALLENGE_SECRET;
  return typeof value === "string" && value.length > 0 ? value : null;
}

function sign(data: string, secret: string): string {
  return createHmac("sha256", secret).update(data).digest("base64url");
}

export function createChallengeToken(payload: ChallengePayload): string | null {
  const secret = getSecret();
  if (!secret) {
    return null;
  }
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${data}.${sign(data, secret)}`;
}

export function verifyChallengeToken(token: string | undefined): ChallengePayload | null {
  const secret = getSecret();
  if (!secret || !token) {
    return null;
  }

  const [data, signature] = token.split(".");
  if (!data || !signature) {
    return null;
  }

  const expected = sign(data, secret);
  const got = Buffer.from(signature);
  const want = Buffer.from(expected);
  if (got.length !== want.length || !timingSafeEqual(got, want)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    return isValidPayload(payload) ? payload : null;
  } catch {
    return null;
  }
}

function isValidPayload(value: unknown): value is ChallengePayload {
  if (!value || typeof value !== "object") {
    return false;
  }
  const p = value as Record<string, unknown>;
  return (
    Array.isArray(p.ids) &&
    p.ids.length > 0 &&
    p.ids.length <= CHALLENGE_SIZE &&
    p.ids.every((id) => Number.isInteger(id) && (id as number) > 0) &&
    Number.isInteger(p.score) &&
    Number.isInteger(p.n) &&
    p.n === p.ids.length &&
    Number.isInteger(p.ts)
  );
}
