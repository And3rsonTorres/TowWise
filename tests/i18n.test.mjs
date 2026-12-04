import assert from "node:assert/strict";
import { MESSAGES, formatMessage } from "../app/lib/i18n/messages.ts";
import { GUIDE_ORDER, getMicroGuideMeta } from "../app/ui/components/guides/guideCatalog.ts";

console.log("🧪 Running TowWise v3.2 Bilingual i18n & Guide Parity Tests...\n");

const enKeys = Object.keys(MESSAGES.en).sort();
const esKeys = Object.keys(MESSAGES.es).sort();

// 1. Exact EN/ES key parity and non-empty values
assert.deepEqual(esKeys, enKeys, "ES and EN message keys must match 1:1");
for (const k of enKeys) {
  assert.ok(MESSAGES.en[k].trim().length > 0, `Empty EN string for ${k}`);
  assert.ok(MESSAGES.es[k].trim().length > 0, `Empty ES string for ${k}`);
  const enVars = [...MESSAGES.en[k].matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  const esVars = [...MESSAGES.es[k].matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  assert.deepEqual(esVars, enVars, `Interpolation placeholders mismatch for ${k}`);
}
console.log(`  ✓ ${enKeys.length} EN/ES dictionary keys verified with matching placeholders`);

// 2. Variable interpolation
assert.equal(formatMessage("en", "auto.upTo", { lbs: "11,000" }), "Up to 11,000 lbs");
assert.equal(formatMessage("es", "auto.upTo", { lbs: "11,000" }), "Hasta 11,000 lbs");
assert.equal(formatMessage("es", "guides.guideNum", { n: 2 }), "GUÍA 02");
console.log("  ✓ Interpolation formatting verified for EN & ES");

// 3. All 4 micro-guides have distinct, non-empty EN & ES metadata
assert.equal(GUIDE_ORDER.length, 4);
for (const id of GUIDE_ORDER) {
  const enMeta = getMicroGuideMeta(id, "en");
  const esMeta = getMicroGuideMeta(id, "es");
  assert.ok(enMeta.title && esMeta.title && enMeta.title !== esMeta.title, `Guide ${id} title must be translated`);
  assert.ok(esMeta.summary.length > 20 && esMeta.keyTakeaway.length > 20, `Guide ${id} ES summary/takeaway complete`);
}
console.log("  ✓ All 4 offline micro-guides verified with EN & ES metadata");

console.log("\n🎉 All 3 Bilingual i18n Parity Test Suites Passed!");
