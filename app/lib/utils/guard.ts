/**
 * Zero-dependency API request guard shared by every route handler.
 * - Fetch Metadata + Origin validation (rejects cross-site & opaque "null" origins; optional origin requirement on writes).
 * - In-memory sliding-window rate limit per client IP and bucket (prefers platform-set IP headers over spoofable XFF).
 * - Pre-parse Content-Length check + streaming byte-limited JSON body reader (closes chunked-encoding bypass).
 */
import { NextRequest, NextResponse } from "next/server";

type Window = { limit: number; ms: number };
const MIN = 60_000;
const LOOPBACK = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;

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

/** Prefers platform-injected IP headers before client-modifiable x-forwarded-for. */
export const clientIp = (req: NextRequest) =>
  req.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() ||
  req.headers.get("cf-connecting-ip")?.trim() ||
  req.headers.get("x-real-ip")?.trim() ||
  req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
  "anon";

const expectedHost = (req: NextRequest) =>
  req.headers.get("x-forwarded-host") || req.headers.get("host") || new URL(req.url).host;

const hostMatches = (urlHeader: string, host: string) => {
  if (!urlHeader || urlHeader === "null") return false;
  try {
    return new URL(urlHeader).host === host;
  } catch {
    return false;
  }
};

export function isSameOrigin(req: NextRequest, requireOrigin = false): boolean {
  if (req.headers.get("sec-fetch-site") === "cross-site") return false;
  const host = expectedHost(req);
  const origin = req.headers.get("origin");
  if (origin !== null) return hostMatches(origin, host);
  if (!requireOrigin || process.env.RATE_LIMIT_DISABLED === "1" || LOOPBACK.test(host)) return true;
  const referer = req.headers.get("referer");
  return referer ? hostMatches(referer, host) : false;
}

/** Escapes user input for an exact, case-insensitive Mongo regex match (prevents regex injection / ReDoS). */
export const exactCi = (s: string) => new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");

/** Streams a JSON body while enforcing a hard byte limit (prevents Transfer-Encoding: chunked bypass). */
export async function readJsonWithLimit<T = unknown>(
  req: NextRequest,
  maxBytes: number,
  extra: Record<string, unknown> = {}
): Promise<{ data: T; error: null } | { data: null; error: NextResponse }> {
  const fail = (status: number, error: string) => ({ data: null, error: NextResponse.json({ ...extra, error }, { status }) });
  const reader = req.body?.getReader();
  let raw: string;
  if (!reader) {
    raw = await req.text().catch(() => "");
    if (new TextEncoder().encode(raw).byteLength > maxBytes) return fail(413, "Payload too large.");
  } else {
    const chunks: Uint8Array[] = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel().catch(() => {});
          return fail(413, "Payload too large.");
        }
        chunks.push(value);
      }
    } catch {
      return fail(400, "Failed to read request body.");
    }
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.byteLength;
    }
    raw = new TextDecoder().decode(merged);
  }
  try {
    return { data: JSON.parse(raw) as T, error: null };
  } catch {
    return fail(400, "Invalid JSON body.");
  }
}

/** Returns an error response when the request must be rejected, otherwise null. `extra` is merged into error bodies. */
export function guardRequest(
  req: NextRequest,
  bucket: GuardBucket,
  { maxBytes, requireOrigin = false, extra = {} }: { maxBytes?: number; requireOrigin?: boolean; extra?: Record<string, unknown> } = {}
): NextResponse | null {
  const fail = (status: number, error: string, headers?: HeadersInit) =>
    NextResponse.json({ ...extra, error }, { status, headers });
  if (!isSameOrigin(req, requireOrigin)) return fail(403, "Cross-origin requests are not allowed.");
  if (maxBytes && Number(req.headers.get("content-length") || 0) > maxBytes) return fail(413, "Payload too large.");
  if (process.env.RATE_LIMIT_DISABLED === "1") return null;
  const retry = rateLimit(`${bucket}:${clientIp(req)}`, LIMITS[bucket]);
  return retry ? fail(429, "Too many requests. Please try again shortly.", { "Retry-After": String(retry) }) : null;
}
