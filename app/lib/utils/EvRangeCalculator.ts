/**
 * EV Towing Range Degradation Calculator
 * Calculates estimated range reduction for electric vehicles (Rivian, Cybertruck, F-150 Lightning,
 * Silverado EV, Model X/Y/3/S, Audi e-tron, Kia EV9) factoring in aerodynamic drag,
 * gross trailer weight, and highway speeds with energy-conserving Wh/mi output.
 */

export interface EvRangeResult {
  isEv: boolean;
  baseRangeMiles: number;
  towingRangeMiles: number;
  rangeDropPercent: number;
  consumptionWhPerMile: number;
  chargingStopsRecommended: string;
  speedImpact: {
    at55mph: number;
    at65mph: number;
    at75mph: number;
  };
  advice: string;
}

const EV_MODELS: Record<string, { baseRange: number; baseEfficiency: number }> = {
  "r1t": { baseRange: 328, baseEfficiency: 480 },
  "r1s": { baseRange: 321, baseEfficiency: 490 },
  "cybertruck": { baseRange: 318, baseEfficiency: 470 },
  "f-150 lightning": { baseRange: 320, baseEfficiency: 510 },
  "silverado ev": { baseRange: 440, baseEfficiency: 520 },
  "model x": { baseRange: 335, baseEfficiency: 360 },
  "model y": { baseRange: 310, baseEfficiency: 300 },
  "model 3": { baseRange: 341, baseEfficiency: 260 },
  "model s": { baseRange: 402, baseEfficiency: 290 },
  "e-tron": { baseRange: 285, baseEfficiency: 420 },
  "etron": { baseRange: 285, baseEfficiency: 420 },
  "ev9": { baseRange: 280, baseEfficiency: 390 },
};

/**
 * Checks whether vehicle is an EV based on Model or Engine description
 */
export function isElectricVehicle(model: string, engine?: string, notes?: string): boolean {
  const combined = `${model} ${engine || ""} ${notes || ""}`.toLowerCase();
  return (
    combined.includes("electric") ||
    combined.includes("bev") ||
    combined.includes("dual motor") ||
    combined.includes("dual-motor") ||
    combined.includes("tri-motor") ||
    combined.includes("quad-motor") ||
    combined.includes("kwh") ||
    combined.includes("cybertruck") ||
    combined.includes("lightning") ||
    combined.includes("silverado ev") ||
    combined.includes("hummer ev") ||
    combined.includes("r1t") ||
    combined.includes("r1s") ||
    combined.includes("rivian") ||
    combined.includes("tesla") ||
    combined.includes("model x") ||
    combined.includes("model y") ||
    combined.includes("model s") ||
    combined.includes("model 3") ||
    combined.includes("e-tron") ||
    combined.includes("etron") ||
    combined.includes("ev9") ||
    combined.includes("mach-e")
  );
}

const clampDrop = (rawDrop: number) => Math.min(0.68, Math.max(0.35, rawDrop));

/**
 * Calculates EV towing range degradation based on trailer weight and highway speed
 */
export function calculateEvTowingRange(
  vehicleModel: string,
  trailerWeight: number,
  cruisingSpeedMph: number = 65,
  engineDesc?: string
): EvRangeResult {
  const m = vehicleModel.toLowerCase();
  const isEv = isElectricVehicle(vehicleModel, engineDesc);

  // Match model baseline or default to standard EV pickup spec
  let baseRange = 310;
  let baseEfficiency = 480;
  for (const [key, spec] of Object.entries(EV_MODELS)) {
    if (m.includes(key)) {
      baseRange = spec.baseRange;
      baseEfficiency = spec.baseEfficiency;
      break;
    }
  }

  // Aero drag + weight penalty model (trailers roughly double effective drag area CdA)
  const weightPenalty = (Math.max(0, trailerWeight) / 1000) * 0.008;
  const aeroPenalty = 0.42;

  // Speed factor: 65 mph baseline, +/- 1.2% per mph difference from 65
  const speedDelta = cruisingSpeedMph - 65;
  const speedPenalty = speedDelta * 0.012;

  const totalDrop = clampDrop(aeroPenalty + weightPenalty + speedPenalty);
  const towingRange = Math.round(baseRange * (1 - totalDrop));
  const dropPercent = Math.round(totalDrop * 100);

  // Energy-conserving consumption: Range * (Wh/mi) = Usable Battery Wh => Wh/mi = baseEfficiency / (1 - totalDrop)
  const consumption = Math.round(baseEfficiency / (1 - totalDrop));

  // Speed breakdown uses the exact same clamp bounds so speedImpact matches towingRangeMiles at 55/65/75 MPH
  const range55 = Math.round(baseRange * (1 - clampDrop(aeroPenalty + weightPenalty - 0.12)));
  const range65 = Math.round(baseRange * (1 - clampDrop(aeroPenalty + weightPenalty)));
  const range75 = Math.round(baseRange * (1 - clampDrop(aeroPenalty + weightPenalty + 0.12)));

  let advice = "Expect approximately 45%–55% range reduction when towing on the highway due to aerodynamic drag.";
  if (cruisingSpeedMph >= 70) {
    advice = "High cruising speed (70+ mph) significantly accelerates battery drain. Slowing down to 60–65 mph can reclaim 20–30 miles of range.";
  }

  const stops =
    towingRange <= 130
      ? "Plan charging stops every 90–110 miles (Leave 15–20% safety buffer)."
      : "Plan charging stops every 120–140 miles.";

  return {
    isEv,
    baseRangeMiles: baseRange,
    towingRangeMiles: towingRange,
    rangeDropPercent: dropPercent,
    consumptionWhPerMile: consumption,
    chargingStopsRecommended: stops,
    speedImpact: {
      at55mph: range55,
      at65mph: range65,
      at75mph: range75,
    },
    advice,
  };
}
