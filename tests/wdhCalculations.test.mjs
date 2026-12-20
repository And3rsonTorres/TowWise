import assert from "node:assert/strict";
import {
  calculateWdhTransfer,
  DEFAULT_VEHICLE_GEOMETRY,
} from "../app/lib/utils/HitchDropCalculator.ts";

console.log("🧪 Running Weight Distribution Hitch (WDH) Physics Tests...\n");

// 1. Unadjusted vs Optimal 50% FALR on Full-Size Pickup
{
  const pickupGeom = DEFAULT_VEHICLE_GEOMETRY["truck"];
  assert.equal(pickupGeom.wheelbaseInches, 145);
  assert.equal(pickupGeom.rearOverhangInches, 48);

  const res = calculateWdhTransfer({
    tongueWeight: 800,
    wheelbaseInches: pickupGeom.wheelbaseInches,
    rearOverhangInches: pickupGeom.rearOverhangInches,
    falrPercent: 50,
    initialSquatInches: 1.5,
  });

  // Unadjusted lift = 800 * (48 / 145) = ~265 lbs
  assert.equal(res.unadjustedFrontLiftLbs, 265);
  // Unadjusted rear load = 800 * (1 + 48 / 145) = ~1065 lbs
  assert.equal(res.unadjustedRearLoadLbs, 1065);
  // 50% restoration = 265 * 0.5 = 133 lbs
  assert.equal(res.frontRestoredLbs, 133);
  // Trailer transfer = 133 * 0.35 = ~47 lbs
  assert.equal(res.trailerTransferredLbs, 47);
  // Rear relief = 133 + 47 = 180 lbs
  assert.equal(res.rearRelievedLbs, 180);
  assert.equal(res.falrStatus, "optimal");
  assert.ok(res.squatRecoveryInches > 0);

  console.log("  ✓ Standard 50% FALR truck load transfer and squat recovery verified");
}

// 2. Under-Tensioned Check (< 50% FALR)
{
  const res = calculateWdhTransfer({
    tongueWeight: 700,
    wheelbaseInches: 121,
    rearOverhangInches: 42,
    falrPercent: 25,
  });

  assert.equal(res.falrStatus, "under_tensioned");
  assert.ok(res.statusAdvice.includes("Front wheels remain light"));
  console.log("  ✓ Under-tensioned warning (< 50% FALR) verified");
}

// 3. 100% Full Front Restoration Check
{
  const res = calculateWdhTransfer({
    tongueWeight: 600,
    wheelbaseInches: 145,
    rearOverhangInches: 48,
    falrPercent: 100,
  });

  assert.equal(res.falrStatus, "full");
  assert.equal(res.frontRestoredLbs, res.unadjustedFrontLiftLbs);
  assert.equal(res.netFrontChangeLbs, 0); // Completely restored to zero difference
  console.log("  ✓ 100% Full Front Axle Load Restoration verified");
}

// 4. Over-Tensioned Danger Check (> 100% FALR)
{
  const res = calculateWdhTransfer({
    tongueWeight: 900,
    wheelbaseInches: 145,
    rearOverhangInches: 48,
    falrPercent: 120,
  });

  assert.equal(res.falrStatus, "over_tensioned");
  assert.ok(res.statusAdvice.includes("Front axle is overloaded"));
  console.log("  ✓ Over-tensioned warning (> 100% FALR) verified");
}

// 5. Default Vehicle Geometry Presets
{
  assert.ok(DEFAULT_VEHICLE_GEOMETRY["truck"]);
  assert.ok(DEFAULT_VEHICLE_GEOMETRY["suv"]);
  assert.ok(DEFAULT_VEHICLE_GEOMETRY["van"]);
  assert.ok(DEFAULT_VEHICLE_GEOMETRY["crossover_car"]);
  console.log("  ✓ Factory vehicle geometry presets verified");
}

// 6. Zero Tongue Weight & Zero Initial Squat Must Not Trigger Phantom Defaults
{
  const zeroTw = calculateWdhTransfer({
    tongueWeight: 0,
    wheelbaseInches: 145,
    rearOverhangInches: 48,
    falrPercent: 50,
    initialSquatInches: 0,
  });

  assert.equal(zeroTw.unadjustedFrontLiftLbs, 0, "0 lb tongue weight must not default to 600 lbs");
  assert.equal(zeroTw.unadjustedRearLoadLbs, 0);
  assert.equal(zeroTw.frontRestoredLbs, 0);
  assert.equal(zeroTw.rearRelievedLbs, 0);
  assert.equal(zeroTw.netFrontChangeLbs, 0);
  assert.equal(zeroTw.netRearChangeLbs, 0);
  assert.equal(zeroTw.squatRecoveryInches, 0, "0 in squat must not default to 1.25 in");

  const zeroSquatWithLoad = calculateWdhTransfer({
    tongueWeight: 800,
    wheelbaseInches: 145,
    rearOverhangInches: 48,
    falrPercent: 50,
    initialSquatInches: 0,
  });
  assert.equal(zeroSquatWithLoad.squatRecoveryInches, 0);
  console.log("  ✓ Zero tongue weight and zero initial squat preserve exact zero values");
}

console.log("\n🎉 All 6 WDH Calculation Engine Tests Passed Successfully!");

