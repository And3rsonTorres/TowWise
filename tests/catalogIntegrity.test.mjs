import assert from "node:assert/strict";
import { SERVERLESS_VEHICLES } from "../app/lib/data/vehicleData.ts";
import { BRAND_ALIASES, matchesVehicleQuery } from "../app/lib/utils/SearchAliases.ts";
import { auditVehicles } from "../scripts/audit-db-trims.mjs";
import {
  normalizeModelName,
  sanitizeTrimRecord,
  isUnreleasedModelYear,
} from "../scripts/sanitize-all-db-trims.mjs";

console.log("🧪 Running TowWise Catalog Integrity, OEM Spec & Sanitizer Tests...\n");

// 1. Embedded catalog must have 0 audit findings (anachronisms, typos, duplicates, >200-char trims)
const findings = auditVehicles(SERVERLESS_VEHICLES);
assert.equal(
  findings.length,
  0,
  `Expected 0 catalog audit findings, got ${findings.length}: ${JSON.stringify(findings.slice(0, 5))}`
);
console.log(`  ✓ Audited all ${SERVERLESS_VEHICLES.length} embedded vehicles with 0 integrity findings`);

// 2. All 30 expected brands exist in embedded catalog
const makes = new Set(SERVERLESS_VEHICLES.map((v) => v.Make));
const expectedMakes = [
  "Acura", "Audi", "BMW", "Buick", "Cadillac", "Chevrolet", "Chrysler", "Dodge",
  "Ford", "GMC", "Honda", "Hyundai", "Infiniti", "Jeep", "Kia", "Land Rover",
  "Lexus", "Lincoln", "Mazda", "Mercedes-Benz", "Mitsubishi", "Nissan", "Porsche",
  "RAM", "Rivian", "Subaru", "Tesla", "Toyota", "Volkswagen", "Volvo",
];
for (const mk of expectedMakes) {
  assert.ok(makes.has(mk), `Missing expected brand "${mk}" in SERVERLESS_VEHICLES`);
}
console.log(`  ✓ All ${expectedMakes.length} expected brands present in embedded catalog`);

// 3. Every BRAND_ALIASES entry (including caddy -> Cadillac) matches >= 1 vehicle
for (const alias of Object.keys(BRAND_ALIASES)) {
  const matched = SERVERLESS_VEHICLES.some((v) => matchesVehicleQuery(v, alias));
  assert.ok(matched, `BRAND_ALIASES entry "${alias}" -> "${BRAND_ALIASES[alias]}" matched 0 vehicles`);
}
console.log(`  ✓ All ${Object.keys(BRAND_ALIASES).length} BRAND_ALIASES entries match real catalog vehicles`);

// 4. Verified OEM factual specs & absence of historical anachronisms
{
  for (const yr of [2024, 2025, 2026]) {
    const f150 = SERVERLESS_VEHICLES.find((v) => v.Year === yr && v.Make === "Ford" && v.Model === "F-150");
    assert.ok(f150, `Missing ${yr} Ford F-150`);
    const maxCap = Math.max(...f150.Trim.map((t) => t["Max Towing Capacity"]));
    assert.equal(maxCap, 13500, `${yr} Ford F-150 max tow must be 13,500 lbs (not 14,000)`);
    const pb = f150.Trim.find((t) => t.TrimName.toLowerCase().includes("powerboost"));
    assert.ok(pb, `Missing PowerBoost trim on ${yr} Ford F-150`);
    assert.equal(pb["Max Towing Capacity"], 11200, `${yr} F-150 PowerBoost must be 11,200 lbs`);
  }

  const sd2020 = SERVERLESS_VEHICLES.find((v) => v.Year === 2020 && v.Make === "Ford" && v.Model === "F-250 Super Duty");
  assert.ok(sd2020 && !sd2020.Trim.some((t) => t.TrimName.includes("6.8L")), "2020 F-250 must not list 6.8L V8");

  const hd2000 = SERVERLESS_VEHICLES.find((v) => v.Year === 2000 && v.Make === "Chevrolet" && v.Model === "Silverado 2500HD");
  assert.ok(hd2000 && !hd2000.Trim.some((t) => t.TrimName.toLowerCase().includes("duramax")), "2000 Silverado 2500HD must not list Duramax");

  const mx2018 = SERVERLESS_VEHICLES.find((v) => v.Year === 2018 && v.Make === "Tesla" && v.Model === "Model X");
  assert.ok(mx2018 && !mx2018.Trim.some((t) => t.TrimName.toLowerCase().includes("plaid")), "2018 Model X must not list Plaid");

  const ram2024 = SERVERLESS_VEHICLES.find((v) => v.Year === 2024 && v.Make === "RAM" && v.Model === "1500");
  assert.ok(ram2024 && !ram2024.Trim.some((t) => t.TrimName.toLowerCase().includes("ecodiesel")), "2024 RAM 1500 must not list EcoDiesel");

  const m3_2023 = SERVERLESS_VEHICLES.find((v) => v.Year === 2023 && v.Make === "Tesla" && v.Model === "Model 3");
  assert.ok(m3_2023, "2023 Tesla Model 3 must exist for sample VIN match");

  const sev2024 = SERVERLESS_VEHICLES.find((v) => v.Year === 2024 && v.Make === "Chevrolet" && v.Model === "Silverado EV");
  assert.ok(sev2024, "2024 Chevrolet Silverado EV must exist");
  console.log("  ✓ F-150 (2024-2026), Super Duty, 2000 2500HD, Model X, RAM 1500, Model 3 & Silverado EV verified");
}

// 5. DB Sanitizer helpers fix all known malformed live-DB strings
{
  assert.equal(normalizeModelName('"Frontier SL'), "Frontier SL");
  assert.equal(normalizeModelName("CX-5 (Turbo"), "CX-5 (Turbo)");
  assert.equal(normalizeModelName("Crosstrek (Plug-In"), "Crosstrek (Plug-In Hybrid)");
  assert.equal(normalizeModelName("Epress 3500"), "Express 3500");
  assert.equal(normalizeModelName("Yukom"), "Yukon");
  assert.equal(normalizeModelName("tundra"), "Tundra");
  assert.equal(normalizeModelName("ETron"), "e-tron");
  assert.equal(normalizeModelName("CX5"), "CX-5");

  const cleanedTrim = sanitizeTrimRecord(
    { TrimName: "Hybrid2.5L Twin Tubro Transit50", Engine: "DAE", Notes: "Twin Tubro" },
    "Audi",
    "e-tron"
  );
  assert.equal(cleanedTrim.TrimName, "Hybrid 2.5L Twin Turbo Transit 150");
  assert.equal(cleanedTrim.Engine, "Dual Electric Motors (quattro e-AWD)");
  assert.equal(cleanedTrim.Notes, "Twin Turbo");

  assert.equal(isUnreleasedModelYear("Mercedes-Benz", "GLE", 2015), true);
  assert.equal(isUnreleasedModelYear("Mercedes-Benz", "GLS", 2016), true);
  assert.equal(isUnreleasedModelYear("Infiniti", "QX80", 2013), true);
  assert.equal(isUnreleasedModelYear("Audi", "Q7", 2006), true);
  assert.equal(isUnreleasedModelYear("Mercedes-Benz", "GLE", 2016), false);
  console.log("  ✓ DB sanitizer model-name, trim-typo, and unreleased-year helpers verified");
}

console.log("\n🎉 All 5 Catalog Integrity & Sanitizer Test Suites Passed!");
