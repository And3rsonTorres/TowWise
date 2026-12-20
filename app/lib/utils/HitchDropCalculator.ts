/**
 * Hitch Drop / Rise & Ball Mount Leveling Calculator
 * Calculates the required ball mount drop or rise to ensure a trailer tows completely level,
 * with optional suspension squat compensation and ball diameter recommendations.
 */

export type BallDiameterSize = "1-7/8\"" | "2\"" | "2-5/16\"";

export interface BallSizeOption {
  size: BallDiameterSize;
  label: string;
  maxGrossWeightLbs: number;
  classRating: string;
  description: string;
  shankDiameter: string;
}

export const HITCH_BALL_SIZE_OPTIONS: BallSizeOption[] = [
  {
    size: "1-7/8\"",
    label: "1-7/8\" Small Ball",
    maxGrossWeightLbs: 2000,
    classRating: "Class I (Light Duty)",
    description: "Jet skis, teardrop micro-campers, small utility/landscaping trailers",
    shankDiameter: "3/4\" Shank",
  },
  {
    size: "2\"",
    label: "2\" Standard Ball",
    maxGrossWeightLbs: 7000,
    classRating: "Class II – IV (Most Common)",
    description: "Small to mid-size campers, boat trailers, enclosed cargo trailers",
    shankDiameter: "3/4\" or 1\" Shank",
  },
  {
    size: "2-5/16\"",
    label: "2-5/16\" Heavy Duty",
    maxGrossWeightLbs: 21000,
    classRating: "Class IV & V (Heavy Duty)",
    description: "Large travel trailers, toy haulers, heavy commercial equipment",
    shankDiameter: "1\" or 1-1/4\" Shank",
  },
];

export interface HitchDropResult {
  hitchReceiverHeight: number; // inches from ground to top of inside receiver tube
  trailerCouplerHeight: number; // inches from ground to bottom of coupler when level
  squatInches: number; // suspension drop under tongue weight (typically 1" to 1.5")
  effectiveHitchHeight: number;
  difference: number; // effectiveHitchHeight - trailerCouplerHeight
  mountType: "drop" | "rise" | "level";
  requiredInches: number; // positive number of drop or rise needed
  recommendedMountSize: string; // e.g., "2\" Drop", "4\" Drop", "6\" Drop", "2\" Rise", "Straight / 0\" Drop"
  ballDiameterRecommendation: "1-7/8\"" | "2\"" | "2-5/16\"";
  trailerStance: "level" | "nose_high" | "nose_low";
  stanceAdvice: string;
}

/**
 * Calculates required ball mount drop or rise
 */
export function calculateHitchDrop(params: {
  hitchReceiverHeight: number;
  trailerCouplerHeight: number;
  accountForSquat?: boolean;
  customSquatInches?: number;
  grossTrailerWeight?: number;
}): HitchDropResult {
  const hitchHeight = Math.max(8, params.hitchReceiverHeight ?? 19);
  const couplerHeight = Math.max(8, params.trailerCouplerHeight ?? 17);
  const gtw = Math.max(0, params.grossTrailerWeight ?? 3500);

  // Default squat: 1.25" if enabled, or custom
  const squat = params.accountForSquat ? (params.customSquatInches ?? 1.25) : 0;
  const effectiveHitchHeight = Number((hitchHeight - squat).toFixed(2));
  const diff = Number((effectiveHitchHeight - couplerHeight).toFixed(2));

  let mountType: HitchDropResult["mountType"] = "level";
  let requiredInches = 0;
  let recommendedMountSize = 'Straight / 0" Drop (Level Mount)';
  let trailerStance: HitchDropResult["trailerStance"] = "level";
  let stanceAdvice = "Trailer will tow completely level. Optimum axle weight distribution and stability.";

  if (diff > 0.5) {
    mountType = "drop";
    requiredInches = Math.abs(diff);

    // Standard commercial drop sizes (2", 4", 6", 8", 10")
    if (requiredInches <= 2.5) {
      recommendedMountSize = '2" Drop Ball Mount';
    } else if (requiredInches <= 4.5) {
      recommendedMountSize = '4" Drop Ball Mount';
    } else if (requiredInches <= 6.5) {
      recommendedMountSize = '6" Drop Ball Mount';
    } else if (requiredInches <= 8.5) {
      recommendedMountSize = '8" Drop Ball Mount';
    } else {
      recommendedMountSize = `${Math.round(requiredInches)}" Deep Drop or Adjustable Shank`;
    }

    trailerStance = "nose_high";
    stanceAdvice = `Vehicle hitch is ${diff}" higher than the level coupler. Without a ${recommendedMountSize}, the trailer will ride nose-high, causing severe rear sway and uneven tire wear.`;
  } else if (diff < -0.5) {
    mountType = "rise";
    requiredInches = Math.abs(diff);

    if (requiredInches <= 2.5) {
      recommendedMountSize = '2" Rise Ball Mount (Inverted)';
    } else if (requiredInches <= 4.5) {
      recommendedMountSize = '4" Rise Ball Mount (Inverted)';
    } else {
      recommendedMountSize = `${Math.round(requiredInches)}" Rise Mount or Adjustable Shank`;
    }

    trailerStance = "nose_low";
    stanceAdvice = `Vehicle hitch is ${Math.abs(diff)}" lower than the level coupler. Without a ${recommendedMountSize}, the trailer will ride nose-low, overloading the front trailer axle and risking ground strikes with the trailer jack.`;
  }

  // Recommended Ball Diameter based on Gross Trailer Weight (SAE standard)
  let ballDiameter: HitchDropResult["ballDiameterRecommendation"] = '2"';
  if (gtw <= 2000) {
    ballDiameter = '1-7/8"';
  } else if (gtw <= 7000) {
    ballDiameter = '2"';
  } else {
    ballDiameter = '2-5/16"';
  }

  return {
    hitchReceiverHeight: hitchHeight,
    trailerCouplerHeight: couplerHeight,
    squatInches: squat,
    effectiveHitchHeight,
    difference: diff,
    mountType,
    requiredInches,
    recommendedMountSize,
    ballDiameterRecommendation: ballDiameter,
    trailerStance,
    stanceAdvice,
  };
}

/**
 * Common factory baseline hitch heights for vehicle classes
 */
export function getVehicleDefaultHitchHeight(vehicleName: string): number {
  const v = vehicleName.toLowerCase();
  // Lifted or 4WD Heavy Duty Pickups (F-250, 2500, 3500)
  if (v.includes("2500") || v.includes("3500") || v.includes("f-250") || v.includes("f-350")) {
    return 22;
  }
  // Full-Size Half-Ton Trucks (F-150, 1500, Tundra, Silverado, Sierra, Titan)
  if (v.includes("1500") || v.includes("f-150") || v.includes("tundra") || v.includes("titan") || v.includes("silverado") || v.includes("sierra")) {
    return 19.5;
  }
  // Midsize Pickups (Tacoma, Colorado, Canyon, Ranger, Frontier, Gladiator)
  if (v.includes("tacoma") || v.includes("colorado") || v.includes("canyon") || v.includes("ranger") || v.includes("frontier") || v.includes("gladiator")) {
    return 18.5;
  }
  // Full-Size SUVs (Tahoe, Suburban, Yukon, Expedition, Sequoia, Armada, Escalade, Navigator)
  if (v.includes("tahoe") || v.includes("suburban") || v.includes("yukon") || v.includes("expedition") || v.includes("sequoia") || v.includes("armada") || v.includes("escalade") || v.includes("navigator")) {
    return 18;
  }
  // Crossovers and Compact SUVs (Outback, RAV4, CR-V, CX-5, Highlander)
  return 14.5;
}

export type VehicleBodyType = "truck" | "suv" | "van" | "crossover_car";

/**
 * Detects vehicle body type for tailored rear profile rendering
 */
export function detectVehicleBodyType(vehicleName: string): VehicleBodyType {
  const v = vehicleName.toLowerCase();
  // Trucks
  if (
    v.includes("f-150") ||
    v.includes("f-250") ||
    v.includes("f-350") ||
    v.includes("1500") ||
    v.includes("2500") ||
    v.includes("3500") ||
    v.includes("silverado") ||
    v.includes("sierra") ||
    v.includes("ram") ||
    v.includes("tundra") ||
    v.includes("tacoma") ||
    v.includes("colorado") ||
    v.includes("canyon") ||
    v.includes("ranger") ||
    v.includes("frontier") ||
    v.includes("gladiator") ||
    v.includes("titan") ||
    v.includes("cybertruck") ||
    v.includes("r1t") ||
    v.includes("lightning")
  ) {
    return "truck";
  }

  // Vans
  if (
    v.includes("transit") ||
    v.includes("express") ||
    v.includes("savana") ||
    v.includes("sprinter") ||
    v.includes("promaster") ||
    v.includes("pacifica") ||
    v.includes("sienna") ||
    v.includes("odyssey") ||
    v.includes("caravan")
  ) {
    return "van";
  }

  // SUVs
  if (
    v.includes("tahoe") ||
    v.includes("suburban") ||
    v.includes("yukon") ||
    v.includes("expedition") ||
    v.includes("sequoia") ||
    v.includes("armada") ||
    v.includes("4runner") ||
    v.includes("explorer") ||
    v.includes("grand cherokee") ||
    v.includes("durango") ||
    v.includes("pathfinder") ||
    v.includes("traverse") ||
    v.includes("telluride") ||
    v.includes("palisade") ||
    v.includes("wrangler") ||
    v.includes("bronco") ||
    v.includes("pilot") ||
    v.includes("ascent") ||
    v.includes("highlander") ||
    v.includes("r1s")
  ) {
    return "suv";
  }

  // Default Crossover / Sedans
  return "crossover_car";
}

export type MountHardwareId = "fixed_drop" | "inverted_rise" | "tri_ball" | "adjustable";

export interface BallMountHardwareOption {
  id: MountHardwareId;
  name: string;
  tagline: string;
  dropCapability: string;
  riseCapability: string;
  maxGrossWeight: string;
  maxTongueWeight: string;
  receiverSize: string;
  bestFor: string;
  features: string[];
}

export const BALL_MOUNT_HARDWARE_OPTIONS: BallMountHardwareOption[] = [
  {
    id: "fixed_drop",
    name: "Fixed Drop Ball Mount",
    tagline: "Standard Drop Shank",
    dropCapability: '2", 4", 6", 8" Drop',
    riseCapability: 'Up to 2" (Standard)',
    maxGrossWeight: "Up to 7,500 lbs",
    maxTongueWeight: "750 lbs",
    receiverSize: '2" Standard Tube',
    bestFor: "Single-trailer owners with standard pickup trucks or SUVs",
    features: [
      "Welded solid steel drop shank",
      "Factory powder coat corrosion shield",
      "Single-pin fixed geometry for maximum rigidity",
    ],
  },
  {
    id: "inverted_rise",
    name: "Inverted Rise Ball Mount",
    tagline: "Reversed Shank for Low Receivers",
    dropCapability: "None (Inverted Orientation)",
    riseCapability: '2", 4", 6" Rise',
    maxGrossWeight: "Up to 7,500 lbs",
    maxTongueWeight: "750 lbs",
    receiverSize: '2" Standard Tube',
    bestFor: "Low ride-height sedans/crossovers towing tall utility trailers",
    features: [
      "Flipped shank orientation lifts coupler",
      "Prevents ground strike on trailer jack",
      "Maintains SAE horizontal tow clearance",
    ],
  },
  {
    id: "tri_ball",
    name: "Tri-Ball Multi-Mount",
    tagline: "3 Welded Balls on Solid Shank",
    dropCapability: 'Straight / 0" Drop (Fixed Axis)',
    riseCapability: 'Straight / 0" Rise',
    maxGrossWeight: "Up to 14,000 lbs (2-5/16\")",
    maxTongueWeight: "1,400 lbs",
    receiverSize: '2" or 2-1/2" Class IV/V',
    bestFor: "Contractors & fleets towing multiple trailers with varied coupler sizes",
    features: [
      "1-7/8\" (2,000 lbs), 2\" (6,000 lbs), 2-5/16\" (10k-14k lbs)",
      "Solid forged steel dual-lug receiver",
      "Tool-free rotation: pull pin and turn to switch ball size",
    ],
  },
  {
    id: "adjustable",
    name: "Channel Adjustable Drop Mount",
    tagline: "Dual-Pin Multi-Height System",
    dropCapability: 'Up to 10" Drop (1" increments)',
    riseCapability: 'Up to 10" Rise',
    maxGrossWeight: "Up to 14,000 lbs",
    maxTongueWeight: "1,400 lbs",
    receiverSize: '2" or 2-1/2" Heavy Duty',
    bestFor: "Lifted/leveled trucks and multi-trailer hauling with varying heights",
    features: [
      "Integrated dual hitch ball (2\" & 2-5/16\")",
      "Precision height adjustment in seconds",
      "Anti-rattle dual lock pin hardware",
    ],
  },
];

export function getRecommendedMountHardware(result: HitchDropResult, gtw: number): MountHardwareId {
  if (result.mountType === "rise") {
    return "inverted_rise";
  }
  if (result.requiredInches > 4.5 || gtw > 10000) {
    return "adjustable";
  }
  if (gtw > 6000) {
    return "tri_ball";
  }
  return "fixed_drop";
}

export interface VehicleGeometry {
  wheelbaseInches: number;
  rearOverhangInches: number; // distance from rear axle center to hitch ball
}

export const DEFAULT_VEHICLE_GEOMETRY: Record<VehicleBodyType, VehicleGeometry> = {
  truck: { wheelbaseInches: 145, rearOverhangInches: 48 },
  suv: { wheelbaseInches: 121, rearOverhangInches: 42 },
  van: { wheelbaseInches: 135, rearOverhangInches: 40 },
  crossover_car: { wheelbaseInches: 108, rearOverhangInches: 36 },
};

export type FalrStatus = "under_tensioned" | "optimal" | "full" | "over_tensioned";

export interface WdhTransferResult {
  unadjustedFrontLiftLbs: number;
  unadjustedRearLoadLbs: number;
  frontRestoredLbs: number;
  rearRelievedLbs: number;
  trailerTransferredLbs: number;
  netFrontChangeLbs: number;
  netRearChangeLbs: number;
  falrStatus: FalrStatus;
  statusLabel: string;
  statusAdvice: string;
  squatRecoveryInches: number;
}

/**
 * Calculates dynamic weight transfer for Weight Distribution Hitch (WDH) systems
 * following SAE J2807 Front Axle Load Restoration (FALR) principles.
 */
export function calculateWdhTransfer(params: {
  tongueWeight: number;
  wheelbaseInches: number;
  rearOverhangInches: number;
  falrPercent: number; // 0 to 120 (50 to 75 is recommended OEM standard)
  initialSquatInches?: number;
}): WdhTransferResult {
  const tw = Math.max(0, params.tongueWeight ?? 600);
  const wb = Math.max(60, params.wheelbaseInches ?? 145);
  const oh = Math.max(20, params.rearOverhangInches ?? 48);
  const falr = Math.max(0, params.falrPercent ?? 50);
  const initialSquat = Math.max(0, params.initialSquatInches ?? 1.25);

  // Unadjusted physics without WDH:
  // Rear axle load = TW * (1 + Overhang / Wheelbase)
  // Front axle lift = TW * (Overhang / Wheelbase)
  const unadjustedFrontLift = Number((tw * (oh / wb)).toFixed(0));
  const unadjustedRearLoad = Number((tw * (1 + oh / wb)).toFixed(0));

  // WDH Front Axle Load Restoration (FALR)
  const frontRestored = Number((unadjustedFrontLift * (falr / 100)).toFixed(0));

  // In SAE J2807 towing dynamics:
  // Counter-moment shifts load onto front axle and trailer axle, relieving the rear axle
  const trailerTransferred = Number((frontRestored * 0.35).toFixed(0));
  const rearRelieved = frontRestored + trailerTransferred;

  const netFrontChange = Number((frontRestored - unadjustedFrontLift).toFixed(0));
  const netRearChange = Number((unadjustedRearLoad - rearRelieved).toFixed(0));

  // Squat recovery: rear lifts back up as load is shifted forward and to trailer
  const squatRecovery = Number(
    Math.min(initialSquat, (initialSquat * (rearRelieved / Math.max(1, unadjustedRearLoad)))).toFixed(2)
  );

  let falrStatus: FalrStatus = "optimal";
  let statusLabel = "Optimal Balance (50%–75% FALR)";
  let statusAdvice =
    "Optimal steering traction and braking balance per SAE J2807 & OEM manufacturer specifications.";

  if (falr < 50) {
    falrStatus = "under_tensioned";
    statusLabel = "Under-Tensioned (< 50% FALR)";
    statusAdvice =
      "Front wheels remain light. May cause headlight aim issues, reduced steering authority, and trailer sway.";
  } else if (falr <= 75) {
    falrStatus = "optimal";
    statusLabel = "Optimal Balance (50%–75% FALR)";
    statusAdvice =
      "SAE J2807 & OEM standard: Restores steering feel without lifting drive axle traction.";
  } else if (falr <= 100) {
    falrStatus = "full";
    statusLabel = "100% Full Front Restoration";
    statusAdvice =
      "Front fender height returned completely to unhitched measurement. Acceptable for heavy hauling.";
  } else {
    falrStatus = "over_tensioned";
    statusLabel = "Over-Tensioned Warning (> 100% FALR)";
    statusAdvice =
      "Front axle is overloaded while rear drive axle is excessively lifted. Risk of reduced rear braking grip and fish-tailing.";
  }

  return {
    unadjustedFrontLiftLbs: unadjustedFrontLift,
    unadjustedRearLoadLbs: unadjustedRearLoad,
    frontRestoredLbs: frontRestored,
    rearRelievedLbs: rearRelieved,
    trailerTransferredLbs: trailerTransferred,
    netFrontChangeLbs: netFrontChange,
    netRearChangeLbs: netRearChange,
    falrStatus,
    statusLabel,
    statusAdvice,
    squatRecoveryInches: squatRecovery,
  };
}


