/**
 * Zero-dependency API request guard shared by every route handler.
 * - Same-origin check (rejects cross-site browser calls via Origin / Sec-Fetch-Site).
 * - In-memory sliding-window rate limit per client IP and bucket (best-effort per serverless instance).
 * - Optional Content-Length cap (413) before the body is parsed.
 */
import { NextRequest, NextResponse } from "next/server";

type Window = { limit: number; ms: number };
const MIN = 60_000;

export const LIMITS = {
  vision: [{ limit: 5, ms: MIN }, { limit: 25, ms: 1440 * MIN }],
  contact: [{ limit: 3, ms: MIN }],
  lookup: [{ limit: 60, ms: MIN }],
} satisfies Record<string, Window[]>;
export type GuardBucket = keyof typeof LIMITS;

const hits = new Map<string, number[]>();

/** Records a hit and returns 0 when allowed, otherwise the Retry-After seconds. */
export function rateLimit(key: string, windows: Window[], now = Date.now()): number {
  const maxMs = Math.max(...windows.map((w) => w.ms));
  const stamps = (hits.get(key) ?? []).filter((t) => now - t < maxMs);
  for (const w of windows) {
    const inWin = stamps.filter((t) => now - t < w.ms);
    if (inWin.length >= w.limit) {
      hits.set(key, stamps);
      return Math.max(1, Math.ceil((inWin[0] + w.ms - now) / 1000));
    }
  }
  hits.set(key, [...stamps, now]);
  if (hits.size > 10_000) hits.delete(hits.keys().next().value!);
  return 0;
}

export const clientIp = (req: NextRequest) =>
  req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "anon";

export function isSameOrigin(req: NextRequest): boolean {
  if (req.headers.get("sec-fetch-site") === "cross-site") return false;
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === (req.headers.get("x-forwarded-host") || req.headers.get("host") || new URL(req.url).host);
  } catch {
    return false;
  }
}

/** Escapes user input for an exact, case-insensitive Mongo regex match (prevents regex injection / ReDoS). */
export const exactCi = (s: string) => new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");

/** Returns an error response when the request must be rejected, otherwise null. `extra` is merged into error bodies. */
export function guardRequest(
  req: NextRequest,
  bucket: GuardBucket,
  { maxBytes, extra = {} }: { maxBytes?: number; extra?: Record<string, unknown> } = {}
): NextResponse | null {
  const fail = (status: number, error: string, headers?: HeadersInit) =>
    NextResponse.json({ ...extra, error }, { status, headers });
  if (!isSameOrigin(req)) return fail(403, "Cross-origin requests are not allowed.");
  if (maxBytes && Number(req.headers.get("content-length") || 0) > maxBytes) return fail(413, "Payload too large.");
  if (process.env.RATE_LIMIT_DISABLED === "1") return null;
  const retry = rateLimit(`${bucket}:${clientIp(req)}`, LIMITS[bucket]);
  return retry ? fail(429, "Too many requests. Please try again shortly.", { "Retry-After": String(retry) }) : null;
}
