import assert from "node:assert/strict";
import {
  buildVehicleSummary,
  classifyVehicleBodyStyle,
  comparePagePath,
  compareSlugForItems,
  filterVehiclesForTrailer,
  makePagePath,
  modelPagePath,
  normalizeTowTypeKey,
  parseCompareSlug,
  toSlug,
  vehiclePagePath,
} from "../app/lib/utils/VehicleSlugs.ts";
import { SERVERLESS_VEHICLES } from "../app/lib/data/vehicleData.ts";

console.log("🧪 Running Vehicle Slugs, Body-Style & Reverse Trailer-Finder Unit Tests...\n");

// 1. Deterministic URL Slugs
assert.equal(toSlug("Mercedes-Benz"), "mercedes-benz");
assert.equal(toSlug("F-150"), "f-150");
assert.equal(toSlug("CR-V"), "cr-v");
assert.equal(toSlug("Town & Country"), "town-and-country");
assert.equal(toSlug("Silverado 2500HD"), "silverado-2500hd");
assert.equal(makePagePath("Land Rover"), "/vehicles/land-rover");
assert.equal(modelPagePath("Ford", "F-150"), "/vehicles/ford/f-150");
assert.equal(vehiclePagePath("RAM", "1500", 2025), "/vehicles/ram/1500/2025");
console.log("  ✓ Deterministic slug & route path builders verified");

// 2. Compare Slug Builder & Parser
const slug2 = compareSlugForItems([
  { make: "Ford", model: "F-150" },
  { make: "Chevrolet", model: "Silverado 1500" },
]);
assert.equal(slug2, "ford-f-150-vs-chevrolet-silverado-1500");
const parsed2 = parseCompareSlug(slug2);
assert.equal(parsed2.length, 2);
assert.equal(parsed2[0].makeModelSlug, "ford-f-150");
assert.equal(parsed2[0].year, undefined);

const slug3Years = comparePagePath([
  { make: "Ford", model: "F-150", year: 2025 },
  { make: "RAM", model: "1500", year: 2025 },
  { make: "Toyota", model: "Tundra", year: 2024 },
]);
assert.equal(slug3Years, "/compare/2025-ford-f-150-vs-2025-ram-1500-vs-2024-toyota-tundra");
const parsed3 = parseCompareSlug(slug3Years.replace("/compare/", ""));
assert.equal(parsed3.length, 3);
assert.equal(parsed3[0].year, 2025);
assert.equal(parsed3[2].year, 2024);
assert.equal(parsed3[2].makeModelSlug, "toyota-tundra");
console.log("  ✓ 2- and 3-vehicle compare slug encoding & parsing verified");

// 3. Body-Style & EV Classification + TowType Normalization
assert.deepEqual(classifyVehicleBodyStyle("Ford", "F-150"), { bodyStyle: "truck", isEv: false });
assert.deepEqual(classifyVehicleBodyStyle("Rivian", "R1T"), { bodyStyle: "truck", isEv: true });
assert.deepEqual(classifyVehicleBodyStyle("Rivian", "R1S"), { bodyStyle: "suv", isEv: true });
assert.deepEqual(classifyVehicleBodyStyle("Honda", "Odyssey"), { bodyStyle: "van", isEv: false });
assert.deepEqual(classifyVehicleBodyStyle("Honda", "Civic"), { bodyStyle: "compact", isEv: false });
assert.equal(normalizeTowTypeKey("Fifth Wheel"), "fifth_wheel");
assert.equal(normalizeTowTypeKey("Gooseneck"), "gooseneck");
assert.equal(normalizeTowTypeKey("Bumper Pull - Weight Distributing"), "weight_distributing");
assert.equal(
  normalizeTowTypeKey("2020-2022 conventional rating (higher gooseneck/5th-wheel available)"),
  "conventional"
);
console.log("  ✓ Body style, EV classification, and TowType prose-safe normalization verified");

// 4. Safety-First Reverse Trailer-to-Vehicle Filter (80% Rule vs Raw 100% Max)
const summaries = SERVERLESS_VEHICLES.map(buildVehicleSummary).filter((s) => s.maxCapacity > 0);
const safe80 = filterVehiclesForTrailer(summaries, {
  trailerWeight: 6000,
  safetyRule: "80",
  limit: 25,
});
assert.equal(safe80.requiredCapacityLbs, 7500);
assert.equal(safe80.safetyMode, "80");
assert.ok(safe80.totalMatches > 10, "Expected >10 models able to tow 6,000 lbs under 80% rule");
for (const row of safe80.results) {
  assert.ok(row.maxCapacity >= 7500, `Expected ${row.make} ${row.model} >= 7500 lbs, got ${row.maxCapacity}`);
  assert.ok(row.safe80Capacity >= 6000);
}

const raw100 = filterVehiclesForTrailer(summaries, {
  trailerWeight: 6000,
  safetyRule: "raw",
  limit: 25,
});
assert.equal(raw100.requiredCapacityLbs, 6000);
assert.ok(raw100.totalMatches >= safe80.totalMatches);

// Body-style & Make narrowing
const fordTrucks = filterVehiclesForTrailer(summaries, {
  trailerWeight: 8000,
  safetyRule: "80",
  bodyStyle: "truck",
  make: "Ford",
  limit: 25,
});
assert.ok(fordTrucks.results.length >= 2);
assert.ok(fordTrucks.results.every((r) => r.make === "Ford" && r.bodyStyle === "truck"));

const evMatches = filterVehiclesForTrailer(summaries, {
  trailerWeight: 5000,
  safetyRule: "80",
  bodyStyle: "ev",
  limit: 25,
});
assert.ok(evMatches.results.length >= 2);
assert.ok(evMatches.results.every((r) => r.isEv === true));
console.log("  ✓ Safety-first 80% vs Raw reverse trailer matcher & facet filters verified");

console.log("\n🎉 All Vehicle Slugs & Reverse Trailer-Finder Tests Passed!");
