import assert from "node:assert/strict";
import { simplifyVehicleTrims } from "../app/lib/utils/TrimSimplifier.ts";
import { lookupOemCodes, parseStickerText } from "../app/lib/utils/OemTowCodes.ts";

console.log("🧪 Running TowWise Multi-Package Simplifier & V3 OEM Code Tests...\n");

// Sample multi-package F-150 dataset
const SAMPLE_TRIMS = [
  {
    TrimName: "SuperCrew Long Bed 3.5L EcoBoost V6 (4WD)",
    Engine: "3.5L EcoBoost V6",
    Drivetrain: "4WD",
    "Max Towing Capacity": 13500,
    Notes: "Tow Type: Bumper Pull - Weight Carrying; Axle Ratio: 3.55; Requires: Tow/Haul Package (53T).",
  },
  {
    TrimName: "SuperCrew Long Bed 3.5L EcoBoost V6 (4WD)",
    Engine: "3.5L EcoBoost V6",
    Drivetrain: "4WD",
    "Max Towing Capacity": 10800,
    Notes: "Tow Type: Bumper Pull - Weight Carrying; Axle Ratio: 3.31; Requires: Standard Tow.",
  },
  {
    TrimName: "SuperCrew Standard Bed 5.0L V8 (4WD)",
    Engine: "5.0L V8",
    Drivetrain: "4WD",
    "Max Towing Capacity": 12900,
    Notes: "Tow Type: Bumper Pull - Weight Carrying; Axle Ratio: 3.73; Requires: Tow/Haul Package (53T).",
  },
  {
    TrimName: "Regular Cab Standard Bed 2.7L EcoBoost V6 (RWD)",
    Engine: "2.7L EcoBoost V6",
    Drivetrain: "RWD",
    "Max Towing Capacity": 8400,
    Notes: "Tow Type: Bumper Pull - Weight Carrying; Axle Ratio: 3.55; Requires: Standard Tow.",
  },
];

// 1. Initial unfiltered summary should surface Drivetrain as first question & conservative min/max
const s0 = simplifyVehicleTrims(SAMPLE_TRIMS, {});
assert.equal(s0.totalTrims, 4);
assert.equal(s0.conservativeMinCapacity, 8400);
assert.equal(s0.potentialMaxCapacity, 13500);
assert.equal(s0.isExactMatch, false);
assert.equal(s0.nextQuestion?.dimension, "drivetrain");
console.log("  ✓ Initial multi-package summary & first adaptive question verified");

// 2. Answering Drivetrain + Engine narrows to 2 configs differing only by Tow Package & Axle Ratio
const s1 = simplifyVehicleTrims(SAMPLE_TRIMS, {
  drivetrain: "4WD",
  engine: "3.5L EcoBoost V6",
});
assert.equal(s1.matchingTrims.length, 2);
assert.equal(s1.conservativeMinCapacity, 10800);
assert.equal(s1.potentialMaxCapacity, 13500);
assert.equal(s1.nextQuestion?.dimension, "towPackage");
assert.equal(s1.nextQuestion?.isTechnical, true);
assert.ok(s1.upgradeSummary?.includes("Tow/Haul Package (53T)"));
console.log("  ✓ Progressive narrowing & 1-line upgrade explanation verified");

// 3. Clicking "I'm not sure" on technical questions preserves conservative safe default
const sUnsure = simplifyVehicleTrims(SAMPLE_TRIMS, {
  drivetrain: "4WD",
  engine: "3.5L EcoBoost V6",
  towPackage: "unsure",
  axleRatio: "unsure",
});
assert.equal(sUnsure.conservativeMinCapacity, 10800);
assert.equal(sUnsure.potentialMaxCapacity, 13500);
assert.equal(sUnsure.nextQuestion, null);
console.log("  ✓ 'I'm not sure' conservative safe-default range verified");

// 4. Exact match when Tow Package is selected (or auto-filled by V3 Camera Scanner)
const sExact = simplifyVehicleTrims(SAMPLE_TRIMS, {
  drivetrain: "4WD",
  engine: "3.5L EcoBoost V6",
  towPackage: "Tow/Haul Package (53T)",
});
assert.equal(sExact.matchingTrims.length, 1);
assert.equal(sExact.isExactMatch, true);
assert.equal(sExact.conservativeMinCapacity, 13500);
console.log("  ✓ Exact trim resolution verified");

// 5. Offline OEM Axle & RPO Code Dictionary tests
const fordCodes = lookupOemCodes("L6, 53T");
assert.equal(fordCodes.length, 2);
assert.equal(fordCodes.find((c) => c.code === "L6")?.axleRatio, "3.73");
assert.equal(fordCodes.find((c) => c.code === "53T")?.hasBrakeController, true);

const gmCodes = lookupOemCodes("NHT GT4 JL1");
assert.equal(gmCodes.length, 3);
assert.equal(gmCodes.find((c) => c.code === "NHT")?.towPackageHint, "Max Trailering");
assert.equal(gmCodes.find((c) => c.code === "GT4")?.axleRatio, "3.73");
console.log("  ✓ Offline Ford/GM/Ram OEM axle & RPO dictionary verified");

// 6. Door-Jamb Sticker Text & VIN Parser test
const sticker = parseStickerText(
  "TIRE AND LOADING INFORMATION The combined weight of occupants and cargo should never exceed 1,685 lbs. VIN: 1FTFW1E84MFA12345 AXLE: L6 PKG: 53T GVWR: 7,050 lbs",
  "barcode"
);
assert.equal(sticker.vin, "1FTFW1E84MFA12345");
assert.equal(sticker.payloadLbs, 1685);
assert.equal(sticker.gvwrLbs, 7050);
assert.equal(sticker.axleRatio, "3.73");
assert.equal(sticker.towPackageName, "Tow/Haul Package");
console.log("  ✓ Door-jamb payload, GVWR, VIN & axle sticker parser verified");

console.log("\n🎉 All 6 Multi-Package Simplifier & V3 OEM Code Test Suites Passed!");
