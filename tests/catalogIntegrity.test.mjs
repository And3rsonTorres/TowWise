import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { SERVERLESS_VEHICLES } from "../app/lib/data/vehicleData.ts";
import { BRAND_ALIASES, matchesVehicleQuery } from "../app/lib/utils/SearchAliases.ts";
import {
  auditVehicles,
  detectCatalogDrift,
  auditCatalogSources,
} from "../scripts/audit-db-trims.mjs";
import {
  normalizeModelName,
  resolveCanonicalVehicle,
  sanitizeTrimRecord,
  isUnreleasedModelYear,
} from "../scripts/sanitize-all-db-trims.mjs";

console.log("🧪 Running TowWise Catalog Integrity, OEM Spec & Sanitizer Tests...\n");

// 1. Embedded catalog must have 0 audit findings (schema, anachronisms, typos, duplicates, >200-char trims)
const findings = auditVehicles(SERVERLESS_VEHICLES, "offline");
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
    {
      TrimName: "Hybrid2.5L Twin Tubro Transit50 (Not Available)",
      Engine: "DAE",
      Drivetrain: "Not Available",
      AxleRatio: "None",
      Notes: "Tow Type: Bumper Pull - Weight Carrying; Axle Ratio: None; Twin Tubro rathing; None",
    },
    "Audi",
    "e-tron"
  );
  assert.equal(cleanedTrim.TrimName, "Hybrid 2.5L Twin Turbo Transit 150");
  assert.equal(cleanedTrim.Engine, "Dual Electric Motors (quattro e-AWD)");
  assert.equal(cleanedTrim.Drivetrain, "Standard");
  assert.equal(cleanedTrim.AxleRatio, undefined);
  assert.equal(cleanedTrim.Notes, "Tow Type: Bumper Pull - Weight Carrying; Twin Turbo rating");

  const fixedDrag = sanitizeTrimRecord(
    { TrimName: "Crew Cab 6.2LV-8", Engine: "5.0L V-13", AxleRatio: "373", Notes: "When properly equiped" },
    "Ford",
    "F-150"
  );
  assert.equal(fixedDrag.TrimName, "Crew Cab 6.2L V-8");
  assert.equal(fixedDrag.Engine, "5.0L V-8");
  assert.equal(fixedDrag.AxleRatio, "3.73");
  assert.equal(fixedDrag.Notes, "When properly equipped");

  const rehomedGmc = resolveCanonicalVehicle(2021, "GMC", "Silverado 1500", { TrimName: "5.3L V8" });
  assert.equal(rehomedGmc.Make, "Chevrolet");
  assert.equal(rehomedGmc.Model, "Silverado 1500");

  const splitTitanXd = resolveCanonicalVehicle(2019, "Nissan", "Titan", { TrimName: "XD 5.0L V-8 Turbo Diesel" });
  assert.equal(splitTitanXd.Model, "Titan XD");

  assert.equal(isUnreleasedModelYear("Mercedes-Benz", "GLE", 2015), true);
  assert.equal(isUnreleasedModelYear("Mercedes-Benz", "GLS", 2016), true);
  assert.equal(isUnreleasedModelYear("Infiniti", "QX80", 2013), true);
  assert.equal(isUnreleasedModelYear("Audi", "Q7", 2006), true);
  assert.equal(isUnreleasedModelYear("Mercedes-Benz", "GLE", 2016), false);
  console.log("  ✓ DB sanitizer model-name, trim-typo, Excel-drag, and unreleased-year helpers verified");
}

// 6. Schema-mismatch, dual-source (offline + Atlas) audit, and cross-source drift detection
{
  const badSchema = auditVehicles(
    [
      {
        Year: 1899,
        Make: "",
        Model: "F-150",
        Trim: [{ TrimName: "", "Max Towing Capacity": "not-a-number" }],
      },
      {
        Year: 2024,
        Make: "Ford",
        Model: "F-150",
        Trim: [{ TrimName: "Over-rated", "Max Towing Capacity": 55000 }],
      },
    ],
    "offline"
  );
  assert.ok(badSchema.some((f) => f.issue.includes("Invalid Year")));
  assert.ok(badSchema.some((f) => f.issue.includes("Invalid Make")));
  assert.ok(badSchema.some((f) => f.issue.includes("TrimName is missing")));
  assert.ok(badSchema.some((f) => f.issue.includes("Invalid Max Towing Capacity")));
  assert.ok(badSchema.every((f) => f.source === "offline"));

  const offlineSample = [
    { Year: 2024, Make: "Ford", Model: "F-150", Trim: [{ TrimName: "3.5L EcoBoost", "Max Towing Capacity": 13500 }] },
  ];
  const atlasDrifted = [
    { Year: 2024, Make: "Ford", Model: "F-150", Trim: [{ TrimName: "3.5L EcoBoost", "Max Towing Capacity": 11000 }] },
    { Year: 2018, Make: "Ford", Model: "F-150", Trim: [{ TrimName: "PowerBoost Hybrid", "Max Towing Capacity": 11200 }] },
  ];

  const drift = detectCatalogDrift(offlineSample, atlasDrifted);
  assert.equal(drift.length, 1, "Expected 2,500 lb Atlas-vs-offline divergence to be flagged");
  assert.equal(drift[0].source, "drift");

  const combined = auditCatalogSources({ offlineVehicles: offlineSample, atlasVehicles: atlasDrifted });
  assert.equal(combined.sources.length, 2);
  assert.equal(combined.sources[0].findings.length, 0);
  assert.equal(combined.sources[1].findings.length, 1, "Atlas 2018 PowerBoost anachronism must be caught");
  assert.equal(combined.driftFindings.length, 1);
  assert.equal(combined.totalFindings, 2);
  console.log("  ✓ Schema validation, dual-source offline+Atlas audit, and drift detection verified");
}

// 7. `audit-db-trims.mjs` CLI audits offline catalog automatically without TOWING_URI and exits 1 on bad fixtures
{
  const envWithoutDb = { ...process.env };
  delete envWithoutDb.TOWING_URI;
  const okRun = spawnSync("./node_modules/.bin/tsx", ["scripts/audit-db-trims.mjs"], {
    cwd: process.cwd(),
    env: envWithoutDb,
    encoding: "utf8",
  });
  assert.equal(okRun.status, 0, `Expected default offline audit-trims to exit 0, got ${okRun.status}:\n${okRun.stdout}\n${okRun.stderr}`);
  assert.ok(okRun.stdout.includes("Auditing bundled offline catalog"));

  const tmpFixture = path.join(os.tmpdir(), `towwise-bad-catalog-${Date.now()}.json`);
  try {
    fs.writeFileSync(
      tmpFixture,
      JSON.stringify([
        { Year: 2019, Make: "Ford", Model: "F-150", Trim: [{ TrimName: "PowerBoost Hybrid", "Max Towing Capacity": 11200 }] },
      ]),
      "utf8"
    );
    const badRun = spawnSync("./node_modules/.bin/tsx", ["scripts/audit-db-trims.mjs", "--file", tmpFixture], {
      cwd: process.cwd(),
      env: envWithoutDb,
      encoding: "utf8",
    });
    assert.equal(badRun.status, 1, "Expected audit-trims CLI to exit 1 when findings exist");
    assert.ok(badRun.stdout.includes("PowerBoost launched in 2021"));
  } finally {
    fs.rmSync(tmpFixture, { force: true });
  }
  console.log("  ✓ audit-trims CLI runs offline automatically (exit 0) and fails CI (exit 1) on anachronisms");
}

console.log("\n🎉 All 7 Catalog Integrity, Schema, Drift & CLI Test Suites Passed!");
