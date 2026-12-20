import assert from "node:assert/strict";
import {
  calculateHitchDrop,
  getVehicleDefaultHitchHeight,
  detectVehicleBodyType,
  getRecommendedMountHardware,
  BALL_MOUNT_HARDWARE_OPTIONS,
  HITCH_BALL_SIZE_OPTIONS,
} from "../app/lib/utils/HitchDropCalculator.ts";

console.log("🧪 Running Hitch Drop / Rise & Leveling Calculator Tests...\n");

// 1. Drop Calculation Test (Hitch higher than coupler)
{
  const res = calculateHitchDrop({
    hitchReceiverHeight: 21,
    trailerCouplerHeight: 17,
    accountForSquat: false,
    grossTrailerWeight: 5000,
  });

  assert.equal(res.mountType, "drop");
  assert.equal(res.requiredInches, 4);
  assert.equal(res.recommendedMountSize, '4" Drop Ball Mount');
  assert.equal(res.trailerStance, "nose_high");
  assert.equal(res.ballDiameterRecommendation, '2"');
  console.log("  ✓ Standard 4\" Drop calculation verified");
}

// 2. Rise Calculation Test (Hitch lower than coupler)
{
  const res = calculateHitchDrop({
    hitchReceiverHeight: 15,
    trailerCouplerHeight: 17,
    accountForSquat: false,
    grossTrailerWeight: 1800,
  });

  assert.equal(res.mountType, "rise");
  assert.equal(res.requiredInches, 2);
  assert.equal(res.recommendedMountSize, '2" Rise Ball Mount (Inverted)');
  assert.equal(res.trailerStance, "nose_low");
  assert.equal(res.ballDiameterRecommendation, '1-7/8"');
  console.log("  ✓ Standard 2\" Rise calculation verified");
}

// 3. Level Trailer Test
{
  const res = calculateHitchDrop({
    hitchReceiverHeight: 17.2,
    trailerCouplerHeight: 17,
    accountForSquat: false,
  });

  assert.equal(res.mountType, "level");
  assert.equal(res.recommendedMountSize, 'Straight / 0" Drop (Level Mount)');
  console.log("  ✓ Level mount detection verified");
}

// 4. Squat Compensation Test
{
  const withoutSquat = calculateHitchDrop({
    hitchReceiverHeight: 20,
    trailerCouplerHeight: 16,
    accountForSquat: false,
  });
  assert.equal(withoutSquat.requiredInches, 4);

  const withSquat = calculateHitchDrop({
    hitchReceiverHeight: 20,
    trailerCouplerHeight: 16,
    accountForSquat: true,
    customSquatInches: 1.5,
  });
  // Effective hitch height = 20 - 1.5 = 18.5 -> difference = 18.5 - 16 = 2.5
  assert.equal(withSquat.effectiveHitchHeight, 18.5);
  assert.equal(withSquat.requiredInches, 2.5);
  console.log("  ✓ Suspension squat compensation verified (4\" unladen -> 2.5\" loaded)");
}

// 5. Heavy Duty & Zero GTW Ball Diameter Test
{
  const res = calculateHitchDrop({
    hitchReceiverHeight: 22,
    trailerCouplerHeight: 18,
    grossTrailerWeight: 10000,
  });
  assert.equal(res.ballDiameterRecommendation, '2-5/16"');

  const zeroGtw = calculateHitchDrop({
    hitchReceiverHeight: 19,
    trailerCouplerHeight: 17,
    grossTrailerWeight: 0,
  });
  assert.equal(zeroGtw.ballDiameterRecommendation, '1-7/8"', "0 lbs GTW must not fall back to 3500 lbs (2\" ball)");
  console.log("  ✓ Heavy-duty 2-5/16\" and zero-GTW 1-7/8\" ball recommendations verified");
}

// 6. Vehicle Class Default Height Test
{
  assert.equal(getVehicleDefaultHitchHeight("Ford F-250 Super Duty"), 22);
  assert.equal(getVehicleDefaultHitchHeight("Ford F-150"), 19.5);
  assert.equal(getVehicleDefaultHitchHeight("GMC Canyon"), 18.5);
  assert.equal(getVehicleDefaultHitchHeight("Nissan Armada"), 18);
  assert.equal(getVehicleDefaultHitchHeight("Cadillac Escalade"), 18);
  assert.equal(getVehicleDefaultHitchHeight("Subaru Outback"), 14.5);
  console.log("  ✓ Vehicle class factory hitch height baselines verified");
}

// 7. Mount Hardware Selection & Smart Recommendation Tests
{
  assert.equal(BALL_MOUNT_HARDWARE_OPTIONS.length, 4);

  // When rise is required
  const riseResult = calculateHitchDrop({ hitchReceiverHeight: 14, trailerCouplerHeight: 18 });
  assert.equal(getRecommendedMountHardware(riseResult, 2000), "inverted_rise");

  // When deep drop is required (> 4.5" drop)
  const deepDropResult = calculateHitchDrop({ hitchReceiverHeight: 24, trailerCouplerHeight: 17 });
  assert.equal(getRecommendedMountHardware(deepDropResult, 4000), "adjustable");

  // When standard drop is required
  const standardDropResult = calculateHitchDrop({ hitchReceiverHeight: 20, trailerCouplerHeight: 17 });
  assert.equal(getRecommendedMountHardware(standardDropResult, 4500), "fixed_drop");

  // When heavy duty / multi-ball utility is required
  assert.equal(getRecommendedMountHardware(standardDropResult, 8000), "tri_ball");

  console.log("  ✓ Mount hardware catalog and recommendation engine verified");
}

// 8. Vehicle Body Type Detection Tests
{
  assert.equal(detectVehicleBodyType("Ford F-150 SuperCrew"), "truck");
  assert.equal(detectVehicleBodyType("Chevrolet Silverado 1500"), "truck");
  assert.equal(detectVehicleBodyType("Toyota Tacoma TRD"), "truck");
  assert.equal(detectVehicleBodyType("Chevrolet Tahoe Premier"), "suv");
  assert.equal(detectVehicleBodyType("Ford Explorer ST"), "suv");
  assert.equal(detectVehicleBodyType("Ford Transit-350 Passenger Van"), "van");
  assert.equal(detectVehicleBodyType("Honda Odyssey Elite"), "van");
  assert.equal(detectVehicleBodyType("Subaru Outback Touring"), "crossover_car");
  assert.equal(detectVehicleBodyType("Toyota RAV4 Hybrid"), "crossover_car");
  console.log("  ✓ Vehicle body type detection verified (truck, suv, van, crossover_car)");
}

// 9. Ball Size Options and Ratings Test
{
  assert.equal(HITCH_BALL_SIZE_OPTIONS.length, 3);
  assert.equal(HITCH_BALL_SIZE_OPTIONS[0].size, '1-7/8"');
  assert.equal(HITCH_BALL_SIZE_OPTIONS[0].maxGrossWeightLbs, 2000);
  assert.equal(HITCH_BALL_SIZE_OPTIONS[1].size, '2"');
  assert.equal(HITCH_BALL_SIZE_OPTIONS[1].maxGrossWeightLbs, 7000);
  assert.equal(HITCH_BALL_SIZE_OPTIONS[2].size, '2-5/16"');
  assert.equal(HITCH_BALL_SIZE_OPTIONS[2].maxGrossWeightLbs, 21000);
  console.log("  ✓ Standard hitch ball size catalog and ratings verified");
}

console.log("\n🎉 All 9 Hitch Drop Calculation Engine Tests Passed Successfully!");
