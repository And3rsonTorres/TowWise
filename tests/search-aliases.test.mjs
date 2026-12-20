import assert from "node:assert/strict";
import {
  normalizeSearchTokens,
  matchesVehicleQuery,
  findBestVehicleMatch,
} from "../app/lib/utils/SearchAliases.ts";
import { SERVERLESS_VEHICLES } from "../app/lib/data/vehicleData.ts";

console.log("🔎 Running Quick Search Brand-Nickname & Alias Tests...\n");

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  ✅ ${name}`);
}

test("expands common brand nicknames into canonical catalog makes", () => {
  assert.deepEqual(normalizeSearchTokens("chevy tahoe"), ["chevrolet", "tahoe"]);
  assert.deepEqual(normalizeSearchTokens("VW Golf"), ["volkswagen", "golf"]);
  assert.deepEqual(normalizeSearchTokens("merc gls"), ["mercedes-benz", "gls"]);
  assert.deepEqual(normalizeSearchTokens("benz g wagon"), ["mercedes-benz", "g-class"]);
  assert.deepEqual(normalizeSearchTokens("bimmer x5"), ["bmw", "x5"]);
  assert.deepEqual(normalizeSearchTokens("subie crosstrek"), ["subaru", "crosstrek"]);
  assert.deepEqual(normalizeSearchTokens("yota tundra"), ["toyota", "tundra"]);
  assert.deepEqual(normalizeSearchTokens("dodge ram 1500"), ["ram", "1500"]);
  assert.deepEqual(normalizeSearchTokens("lr defender"), ["land", "rover", "defender"]);
});

test("matches 'chevy' and 'chevy tahoe' against real Chevrolet catalog entries", () => {
  const chevyHits = SERVERLESS_VEHICLES.filter((v) => matchesVehicleQuery(v, "chevy"));
  assert.ok(chevyHits.length > 0, "Expected 'chevy' to match Chevrolet vehicles");
  assert.ok(chevyHits.every((v) => v.Make === "Chevrolet"));

  const tahoeHits = SERVERLESS_VEHICLES.filter((v) => matchesVehicleQuery(v, "chevy tahoe"));
  assert.ok(tahoeHits.length > 0, "Expected 'chevy tahoe' to match Chevrolet Tahoe");
  assert.ok(tahoeHits.every((v) => v.Make === "Chevrolet" && v.Model === "Tahoe"));
});

test("matches hyphenless and spaced model shorthand (f150, f250, crv, rav 4, 4 runner, model3, cx90)", () => {
  const f150 = SERVERLESS_VEHICLES.filter((v) => matchesVehicleQuery(v, "ford f150"));
  assert.ok(f150.length > 0 && f150.every((v) => v.Model.startsWith("F-150")));

  const f250 = SERVERLESS_VEHICLES.filter((v) => matchesVehicleQuery(v, "ford f250 superduty"));
  assert.ok(f250.length > 0 && f250.every((v) => v.Model.includes("F-250")));

  const fourRunner = SERVERLESS_VEHICLES.filter((v) => matchesVehicleQuery(v, "yota 4 runner"));
  assert.ok(fourRunner.length > 0 && fourRunner.every((v) => v.Model === "4Runner"));

  const model3 = SERVERLESS_VEHICLES.filter((v) => matchesVehicleQuery(v, "tesla model3"));
  assert.ok(model3.length > 0 && model3.every((v) => v.Model === "Model 3"));

  const cx90 = SERVERLESS_VEHICLES.filter((v) => matchesVehicleQuery(v, "mazda cx90"));
  assert.ok(cx90.length > 0 && cx90.every((v) => v.Model === "CX-90"));

  // Verify punctuation/space normalization for models like CR-V and RAV4
  const crvFixture = { Year: 2024, Make: "Honda", Model: "CR-V", Trim: [{ TrimName: "EX-L", "Max Towing Capacity": 1500 }] };
  const rav4Fixture = { Year: 2024, Make: "Toyota", Model: "RAV4", Trim: [{ TrimName: "Adventure", "Max Towing Capacity": 3500 }] };
  assert.equal(matchesVehicleQuery(crvFixture, "honda crv"), true);
  assert.equal(matchesVehicleQuery(crvFixture, "honda cr v"), true);
  assert.equal(matchesVehicleQuery(rav4Fixture, "yota rav 4"), true);
});

test("matches vw, merc/benz, bimmer, subie, landrover, and dodge ram against real catalog", () => {
  assert.ok(SERVERLESS_VEHICLES.some((v) => matchesVehicleQuery(v, "vw golf") && v.Make === "Volkswagen"));
  assert.ok(SERVERLESS_VEHICLES.some((v) => matchesVehicleQuery(v, "merc gls") && v.Make === "Mercedes-Benz"));
  assert.ok(SERVERLESS_VEHICLES.some((v) => matchesVehicleQuery(v, "benz g wagon") && v.Model === "G-Class"));
  assert.ok(SERVERLESS_VEHICLES.some((v) => matchesVehicleQuery(v, "bimmer x5") && v.Make === "BMW"));
  assert.ok(SERVERLESS_VEHICLES.some((v) => matchesVehicleQuery(v, "subie crosstrek") && v.Make === "Subaru"));
  assert.ok(SERVERLESS_VEHICLES.some((v) => matchesVehicleQuery(v, "landrover defender") && v.Make === "Land Rover"));
  assert.ok(SERVERLESS_VEHICLES.some((v) => matchesVehicleQuery(v, "dodge ram 1500") && v.Make === "RAM"));
});

test("does not false-match across word boundaries (e.g. '4f' against '2024 Ford')", () => {
  const sample = {
    Year: 2024,
    Make: "Ford",
    Model: "F-150",
    Trim: [{ TrimName: "5.0L V8", "Max Towing Capacity": 13000 }],
  };
  assert.equal(matchesVehicleQuery(sample, "4f"), false);
  assert.equal(matchesVehicleQuery(sample, "ford f150 v8"), true);
});

test("findBestVehicleMatch resolves every Popular pill to its newest matching year", () => {
  const popular = [
    "Ford F-150",
    "Chevy Tahoe",
    "Ram 1500",
    "Toyota Tundra",
    "Subaru Crosstrek",
    "Honda Civic",
    "Tesla Model Y",
  ];
  for (const term of popular) {
    const best = findBestVehicleMatch(SERVERLESS_VEHICLES, term);
    assert.ok(best, `Expected Popular term "${term}" to resolve to a vehicle`);
    const allMatches = SERVERLESS_VEHICLES.filter((v) => matchesVehicleQuery(v, term));
    const maxYear = Math.max(...allMatches.map((v) => v.Year));
    assert.equal(best.Year, maxYear, `Expected "${term}" to pick newest year ${maxYear}, got ${best.Year}`);
  }
  const tahoe = findBestVehicleMatch(SERVERLESS_VEHICLES, "Chevy Tahoe");
  assert.equal(tahoe?.Make, "Chevrolet");
  assert.equal(tahoe?.Model, "Tahoe");
});

console.log(`\n✅ All ${passed} quick-search alias checks passed.`);
