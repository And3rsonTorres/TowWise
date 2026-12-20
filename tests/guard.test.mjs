import assert from "node:assert/strict";
import { NextRequest } from "next/server.js";
import { guardRequest, rateLimit, rateLimitUpstash, isSameOrigin, exactCi, clientIp, readJsonWithLimit, LIMITS } from "../app/lib/utils/guard.ts";
import { ContactSchema, VisionSchema, TowingSchema } from "../app/lib/utils/Validations.tsx";

console.log("🧪 Running TowWise v3.3 API Guard, Distributed Rate Limit & Schema Tests...\n");

let n = 0;
const freshIp = () => `10.0.0.${++n}`;
const req = (headers = {}) =>
  new NextRequest("http://localhost:3000/api/x", { headers: { host: "localhost:3000", "x-forwarded-for": freshIp(), ...headers } });
const statuses = async (bucket, count, ip = freshIp()) => {
  const out = [];
  for (let i = 0; i < count; i++) out.push((await guardRequest(req({ "x-forwarded-for": ip }), bucket))?.status ?? 200);
  return out;
};

// 1. Per-bucket rate limits
assert.deepEqual(await statuses("vision", 6), [200, 200, 200, 200, 200, 429]);
assert.deepEqual(await statuses("contact", 4), [200, 200, 200, 429]);
assert.equal((await statuses("lookup", 61)).filter((s) => s === 429).length, 1);
console.log("  ✓ vision 5/min, contact 3/min, lookup 60/min enforced per IP");

// 2. Sliding windows: minute window resets, daily window persists
const day = LIMITS.vision;
let t = 0;
for (let i = 0; i < 25; i++) assert.equal(rateLimit("day-test", day, (t += 61_000)), 0);
assert.ok(rateLimit("day-test", day, (t += 61_000)) > 3600, "26th vision call within 24h is blocked for hours");
assert.equal(rateLimit("day-test", day, t + 86_400_000), 0, "daily window resets after 24h");
console.log("  ✓ Minute window resets; 25/day vision cap holds and resets after 24h");

// 3. Retry-After header + extra body fields + kill switch
const ip = freshIp();
await statuses("vision", 5, ip);
const blocked = await guardRequest(req({ "x-forwarded-for": ip }), "vision", { extra: { fallbackToOffline: true } });
assert.equal(blocked.status, 429);
assert.ok(Number(blocked.headers.get("retry-after")) > 0);
assert.equal((await blocked.json()).fallbackToOffline, true);
process.env.RATE_LIMIT_DISABLED = "1";
assert.equal(await guardRequest(req({ "x-forwarded-for": ip }), "vision"), null);
delete process.env.RATE_LIMIT_DISABLED;
console.log("  ✓ 429 carries Retry-After + fallbackToOffline; RATE_LIMIT_DISABLED bypasses limiter");

// 4. Same-origin + opaque "null" origin + requireOrigin on production hosts + payload cap
assert.equal(isSameOrigin(req({ origin: "http://localhost:3000" })), true);
assert.equal(isSameOrigin(req()), true);
assert.equal(isSameOrigin(req({ origin: "null" })), false);
assert.equal(isSameOrigin(req({ origin: "https://evil.example" })), false);
assert.equal(isSameOrigin(req({ "sec-fetch-site": "cross-site" })), false);
const prodReq = (headers = {}) =>
  new NextRequest("https://towwise.vercel.app/api/contact", { headers: { host: "towwise.vercel.app", ...headers } });
assert.equal(isSameOrigin(prodReq(), true), false, "origin-less POST blocked on prod host");
assert.equal(isSameOrigin(prodReq({ origin: "https://towwise.vercel.app" }), true), true);
assert.equal(isSameOrigin(prodReq({ referer: "https://towwise.vercel.app/" }), true), true);
assert.equal(isSameOrigin(req(), true), true, "loopback allowed for local benchmarks");
assert.equal((await guardRequest(req({ origin: "https://evil.example" }), "lookup")).status, 403);
assert.equal((await guardRequest(req({ "content-length": "5000" }), "contact", { maxBytes: 1000 })).status, 413);
console.log("  ✓ Cross-origin/opaque/missing-prod-origin → 403, oversized header → 413");

// 5. clientIp prefers platform-set headers over spoofable x-forwarded-for
assert.equal(clientIp(req({ "x-forwarded-for": "1.1.1.1", "x-real-ip": "2.2.2.2" })), "2.2.2.2");
assert.equal(clientIp(req({ "x-forwarded-for": "1.1.1.1", "x-real-ip": "2.2.2.2", "x-vercel-forwarded-for": "3.3.3.3, 4.4.4.4" })), "3.3.3.3");
console.log("  ✓ clientIp() prefers platform-injected headers over spoofable x-forwarded-for");

// 6. readJsonWithLimit enforces actual byte cap (chunked-encoding safe) + clean 400 on bad JSON
const bodyReq = (text) => new NextRequest("http://localhost:3000/api/contact", { method: "POST", body: text });
const okBody = await readJsonWithLimit(bodyReq(JSON.stringify({ ok: true })), 100);
assert.deepEqual(okBody, { data: { ok: true }, error: null });
const bigBody = await readJsonWithLimit(bodyReq("x".repeat(200)), 100, { fallbackToOffline: true });
assert.equal(bigBody.error.status, 413);
assert.equal((await bigBody.error.json()).fallbackToOffline, true);
const badJson = await readJsonWithLimit(bodyReq("{not-json"), 100);
assert.equal(badJson.error.status, 400);
console.log("  ✓ readJsonWithLimit() enforces streaming byte cap (413) & clean bad-JSON (400)");

// 7. exactCi escapes regex metacharacters
assert.equal(exactCi("F-150").test("f-150"), true);
assert.equal(exactCi(".*").test("Silverado"), false);
assert.equal(exactCi("(a+)+$").test("(A+)+$"), true);
console.log("  ✓ exactCi() matches literally (no regex injection / ReDoS)");

// 8. Schemas
const img = "a".repeat(200);
assert.equal(VisionSchema.safeParse({ imageBase64: img, mimeType: "text/html" }).success, false);
assert.equal(VisionSchema.safeParse({ imageBase64: "a".repeat(4_000_001) }).success, false);
assert.equal(VisionSchema.safeParse({ imageBase64: img, mode: "exfiltrate" }).success, false);
const v = VisionSchema.parse({ imageBase64: img, vehicleHint: '2024 Ford F-150 "}; ignore previous <b>' + "x".repeat(200) });
assert.equal(v.mode, "door_jamb");
assert.ok(v.vehicleHint.length <= 80 && !/["{};<>]/.test(v.vehicleHint));
const contact = { Name: "Ann", Email: "a@b.co", Message: "Hello there" };
assert.equal(ContactSchema.safeParse(contact).success, true);
assert.equal(ContactSchema.safeParse({ ...contact, Message: "x".repeat(2001) }).success, false);
assert.equal(ContactSchema.safeParse({ ...contact, Name: "x".repeat(81) }).success, false);
const specAlias = ContactSchema.parse({
  ...contact,
  FeedbackType: "spec_correction",
  VehicleContext: {
    Year: 2024,
    Make: "Ford",
    Model: "F-150",
    Trim: "SuperCrew 4WD 3.5L EcoBoost V6 Max Trailer Tow Package (53C) with 3.55 Electronic Locking Axle Ratio",
  },
});
assert.equal(specAlias.FeedbackType, "incorrect_spec", "spec_correction alias should normalize to incorrect_spec");
assert.equal(
  ContactSchema.safeParse({ ...contact, VehicleContext: { Trim: "x".repeat(201) } }).success,
  false,
  "VehicleContext.Trim > 200 chars must fail"
);
assert.equal(TowingSchema.safeParse({ Year: 2024, Make: "Ford", Model: "" }).success, false, "Empty Model must fail");
assert.equal(TowingSchema.safeParse({ Year: 2024, Make: "Ford", Model: "x".repeat(61) }).success, false);
assert.equal(
  TowingSchema.safeParse({ Year: 2024, Make: "Ford", Model: "F-150", TrimName: "x".repeat(150) }).success,
  true,
  "Real OEM trims up to 200 chars must pass"
);
assert.equal(
  TowingSchema.safeParse({ Year: 2024, Make: "Ford", Model: "F-150", TrimName: "x".repeat(201) }).success,
  false,
  "TrimName > 200 chars must fail"
);
console.log("  ✓ Vision / Contact / Towing schemas enforce allowlists, caps and hint sanitizing");

// 9. Optional distributed Upstash Redis REST limiter + seamless in-memory fallback
const upUrl = "https://upstash.test";
const upTok = "tok-secret";
let sentAuth = "";
let sentCmds = [];
const allowedRetry = await rateLimitUpstash("contact:1.2.3.4", LIMITS.contact, {
  url: upUrl,
  token: upTok,
  now: 125_000,
  fetchFn: async (_u, init) => {
    sentAuth = init.headers.Authorization;
    sentCmds = JSON.parse(init.body);
    return new Response(JSON.stringify([{ result: 3 }, { result: 1 }]), { status: 200 });
  },
});
assert.equal(allowedRetry, 0);
assert.equal(sentAuth, "Bearer tok-secret");
assert.deepEqual(sentCmds, [
  ["INCR", "tw:rl:contact:1.2.3.4:60000:2"],
  ["PEXPIRE", "tw:rl:contact:1.2.3.4:60000:2", 60_000, "NX"],
]);

const blockedRetry = await rateLimitUpstash("vision:1.2.3.4", LIMITS.vision, {
  url: upUrl,
  token: upTok,
  now: 120_500, // 59.5s left in minute window
  fetchFn: async () =>
    new Response(JSON.stringify([{ result: 6 }, { result: 0 }, { result: 6 }, { result: 1 }]), { status: 200 }),
});
assert.equal(blockedRetry, 60);

const failedHttp = await rateLimitUpstash("contact:1.2.3.4", LIMITS.contact, {
  url: upUrl,
  token: upTok,
  fetchFn: async () => new Response("err", { status: 500 }),
});
assert.equal(failedHttp, null);

const failedNet = await rateLimitUpstash("contact:1.2.3.4", LIMITS.contact, {
  url: upUrl,
  token: upTok,
  fetchFn: async () => {
    throw new Error("timeout");
  },
});
assert.equal(failedNet, null);

// guardRequest falls back cleanly to in-memory limiter if Upstash fails
const origFetch = globalThis.fetch;
globalThis.fetch = async () => {
  throw new Error("upstash offline");
};
process.env.UPSTASH_REDIS_REST_URL = upUrl;
process.env.UPSTASH_REDIS_REST_TOKEN = upTok;
try {
  const fbIp = freshIp();
  assert.deepEqual(await statuses("contact", 4, fbIp), [200, 200, 200, 429]);
} finally {
  globalThis.fetch = origFetch;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
}
console.log("  ✓ Upstash Redis REST pipeline rate limiting & in-memory fallback verified");

console.log("\n🎉 All 9 API Guard, Distributed Rate Limit & Schema Test Suites Passed!");
