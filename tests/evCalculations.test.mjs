import assert from "node:assert/strict";
import {
  isElectricVehicle,
  calculateEvTowingRange,
} from "../app/lib/utils/EvRangeCalculator.ts";

console.log("🧪 Running EV Towing Range Engine Tests...\n");

// 1. EV Model Detection
assert.equal(isElectricVehicle("Rivian R1T"), true);
assert.equal(isElectricVehicle("Tesla Cybertruck"), true);
assert.equal(isElectricVehicle("Tesla Model Y"), true);
assert.equal(isElectricVehicle("Tesla Model X"), true);
assert.equal(isElectricVehicle("Audi ETron"), true);
assert.equal(isElectricVehicle("Chevrolet Silverado EV"), true);
assert.equal(isElectricVehicle("F-150 Lightning"), true);
assert.equal(isElectricVehicle("Ford F-150", "3.5L EcoBoost V6"), false);
assert.equal(isElectricVehicle("Toyota Tundra", "3.4L Twin Turbo V6"), false);
console.log("  ✓ EV Powertrain identification verified");

// 2. Range Degradation & Energy-Conserving Wh/mi
const r1t = calculateEvTowingRange("Rivian R1T", 7000, 65);
assert.equal(r1t.isEv, true);
assert(r1t.towingRangeMiles < r1t.baseRangeMiles * 0.6, "Range should drop > 40%");
assert(r1t.towingRangeMiles > r1t.baseRangeMiles * 0.35, "Range should not drop > 65%");
assert.equal(r1t.speedImpact.at65mph, r1t.towingRangeMiles, "speedImpact.at65mph must match towingRangeMiles at 65 mph");

const modelY = calculateEvTowingRange("Tesla Model Y", 3500, 65);
assert(modelY.consumptionWhPerMile < r1t.consumptionWhPerMile, "Model Y Wh/mi must reflect its lighter 300 Wh/mi baseline, not hardcoded 480");
assert(modelY.consumptionWhPerMile >= 500, "Energy-conserving Wh/mi = base / (1 - drop) must exceed linear approximation");
console.log("  ✓ Aerodynamic drag & energy-conserving Wh/mi verified (~" + r1t.towingRangeMiles + " mi / " + r1t.baseRangeMiles + " mi)");

// 3. Cruising Speed Impact & Clamping Consistency
const speed55 = calculateEvTowingRange("Rivian R1T", 7000, 55);
const speed75 = calculateEvTowingRange("Rivian R1T", 7000, 75);
assert(speed55.towingRangeMiles > speed75.towingRangeMiles, "55 MPH must yield significantly higher range than 75 MPH");
const heavy = calculateEvTowingRange("Rivian R1T", 25000, 65);
assert.equal(heavy.speedImpact.at65mph, heavy.towingRangeMiles, "Clamped speedImpact.at65mph must match clamped towingRangeMiles");
assert(heavy.speedImpact.at75mph >= Math.round(heavy.baseRangeMiles * 0.32), "speedImpact.at75mph must respect 0.68 max drop clamp");
console.log("  ✓ Cruising speed sensitivity & clamping consistency verified (55 MPH: " + speed55.towingRangeMiles + " mi vs 75 MPH: " + speed75.towingRangeMiles + " mi)");

console.log("\n🎉 All EV Towing Range Engine Tests Passed Successfully!");
