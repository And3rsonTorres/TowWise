/**
 * Offline OEM Axle Ratio, RPO Tow Package Code Dictionary & Door-Jamb Sticker Parser.
 * Works 100% offline at campsites and boat ramps with zero API calls.
 */

export interface OemCodeMatch {
  code: string;
  brand: "Ford" | "GM" | "Ram" | "Toyota" | "Universal";
  category: "axle_ratio" | "tow_package" | "hardware";
  label: string;
  axleRatio?: string;
  towPackageHint?: string;
  hasBrakeController?: boolean;
}

export interface StickerScanResult {
  source: "barcode" | "device_ai" | "cloud_vision" | "manual_code";
  vin?: string;
  payloadLbs?: number;
  gvwrLbs?: number;
  axleCode?: string;
  axleRatio?: string;
  rpoCodes?: string[];
  towPackageName?: string;
  hitchClass?: string;
  has7Pin?: boolean;
  hasBrakeController?: boolean;
  matchedCodes: OemCodeMatch[];
  confidence?: "high" | "medium" | "low";
  summary: string;
}

export const OEM_CODE_DICTIONARY: Record<string, OemCodeMatch> = {
  // ---- FORD DOOR-JAMB AXLE CODES ----
  "19": { code: "19", brand: "Ford", category: "axle_ratio", label: "3.55 Non-Limited Slip Axle", axleRatio: "3.55" },
  "27": { code: "27", brand: "Ford", category: "axle_ratio", label: "3.31 Non-Limited Slip Axle", axleRatio: "3.31" },
  "26": { code: "26", brand: "Ford", category: "axle_ratio", label: "3.73 Non-Limited Slip Axle", axleRatio: "3.73" },
  "L3": { code: "L3", brand: "Ford", category: "axle_ratio", label: "3.31 Electronic Locking Axle", axleRatio: "3.31" },
  "L6": { code: "L6", brand: "Ford", category: "axle_ratio", label: "3.73 Electronic Locking Axle", axleRatio: "3.73" },
  "L9": { code: "L9", brand: "Ford", category: "axle_ratio", label: "3.55 Electronic Locking Axle", axleRatio: "3.55" },
  "3L": { code: "3L", brand: "Ford", category: "axle_ratio", label: "3.73 Electronic Locking Super Duty Axle", axleRatio: "3.73" },
  "3J": { code: "3J", brand: "Ford", category: "axle_ratio", label: "3.55 Electronic Locking Super Duty Axle", axleRatio: "3.55" },
  "3H": { code: "3H", brand: "Ford", category: "axle_ratio", label: "3.31 Electronic Locking Super Duty Axle", axleRatio: "3.31" },
  "4L": { code: "4L", brand: "Ford", category: "axle_ratio", label: "4.30 Electronic Locking Heavy-Duty Axle", axleRatio: "4.30" },
  "4N": { code: "4N", brand: "Ford", category: "axle_ratio", label: "4.10 Limited-Slip Dually Axle", axleRatio: "4.10" },
  "H9": { code: "H9", brand: "Ford", category: "axle_ratio", label: "3.55 Limited-Slip Axle", axleRatio: "3.55" },
  "B6": { code: "B6", brand: "Ford", category: "axle_ratio", label: "3.73 Limited-Slip Axle", axleRatio: "3.73" },

  // ---- FORD TOW PACKAGE CODES ----
  "53A": { code: "53A", brand: "Ford", category: "tow_package", label: "Trailer Tow Package (53A)", towPackageHint: "Trailer Tow Package" },
  "53B": { code: "53B", brand: "Ford", category: "tow_package", label: "Class IV Trailer Hitch (53B)", towPackageHint: "Class IV Hitch" },
  "53C": { code: "53C", brand: "Ford", category: "tow_package", label: "Max Trailer Tow Package (53C)", towPackageHint: "Max Trailer Tow", hasBrakeController: true },
  "53T": { code: "53T", brand: "Ford", category: "tow_package", label: "Tow/Haul Package (53T)", towPackageHint: "Tow/Haul Package", hasBrakeController: true },
  "535": { code: "535", brand: "Ford", category: "tow_package", label: "High-Capacity Trailer Tow Package (535)", towPackageHint: "High-Capacity", hasBrakeController: true },

  // ---- GM (CHEVROLET / GMC) RPO CODES ----
  "NHT": { code: "NHT", brand: "GM", category: "tow_package", label: "Max Trailering Package (NHT)", towPackageHint: "Max Trailering", hasBrakeController: true },
  "Z82": { code: "Z82", brand: "GM", category: "tow_package", label: "Trailering Equipment Package (Z82)", towPackageHint: "Trailering Package" },
  "ZL6": { code: "ZL6", brand: "GM", category: "tow_package", label: "ProGrade Trailering System (ZL6)", towPackageHint: "ProGrade Trailering", hasBrakeController: true },
  "JL1": { code: "JL1", brand: "GM", category: "hardware", label: "Integrated Trailer Brake Controller (JL1)", hasBrakeController: true },
  "GU5": { code: "GU5", brand: "GM", category: "axle_ratio", label: "3.23 Rear Axle Ratio (GU5)", axleRatio: "3.23" },
  "GU6": { code: "GU6", brand: "GM", category: "axle_ratio", label: "3.42 Rear Axle Ratio (GU6)", axleRatio: "3.42" },
  "GT4": { code: "GT4", brand: "GM", category: "axle_ratio", label: "3.73 Rear Axle Ratio (GT4)", axleRatio: "3.73" },
  "GT5": { code: "GT5", brand: "GM", category: "axle_ratio", label: "4.10 Rear Axle Ratio (GT5)", axleRatio: "4.10" },

  // ---- RAM / DODGE SALES CODES ----
  "AHC": { code: "AHC", brand: "Ram", category: "tow_package", label: "Trailer Tow Group (AHC)", towPackageHint: "Trailer Tow Group", hasBrakeController: true },
  "AHD": { code: "AHD", brand: "Ram", category: "tow_package", label: "Heavy-Duty Snow Plow / Tow Prep (AHD)", towPackageHint: "Heavy-Duty" },
  "XHC": { code: "XHC", brand: "Ram", category: "hardware", label: "Trailer Brake Control (XHC)", hasBrakeController: true },
  "DMC": { code: "DMC", brand: "Ram", category: "axle_ratio", label: "3.21 Rear Axle Ratio (DMC)", axleRatio: "3.21" },
  "DMD": { code: "DMD", brand: "Ram", category: "axle_ratio", label: "3.55 Rear Axle Ratio (DMD)", axleRatio: "3.55" },
  "DMH": { code: "DMH", brand: "Ram", category: "axle_ratio", label: "3.92 Rear Axle Ratio (DMH)", axleRatio: "3.92" },
  "DMF": { code: "DMF", brand: "Ram", category: "axle_ratio", label: "4.10 Rear Axle Ratio (DMF)", axleRatio: "4.10" },

  // ---- TOYOTA TOW CODES ----
  "TOW": { code: "TOW", brand: "Toyota", category: "tow_package", label: "Factory Towing Package (TOW)", towPackageHint: "Tow Package" },
};

/**
 * Look up one or more space/comma-separated OEM axle or RPO codes offline.
 */
export function lookupOemCodes(rawInput: string): OemCodeMatch[] {
  const tokens = rawInput
    .toUpperCase()
    .split(/[\s,;|/]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const matches: OemCodeMatch[] = [];

  for (const token of tokens) {
    const match = OEM_CODE_DICTIONARY[token];
    if (match && !seen.has(match.code)) {
      seen.add(match.code);
      matches.push(match);
    }
  }
  return matches;
}

/**
 * Parse raw text from a barcode/QR scan, door-jamb sticker, or manual entry offline.
 */
export function parseStickerText(
  rawText: string,
  source: StickerScanResult["source"] = "manual_code"
): StickerScanResult {
  const upper = rawText.toUpperCase();

  // 1. Extract 17-character VIN (excludes I, O, Q)
  const vinMatch = upper.match(/\b[A-HJ-NPR-Z0-9]{17}\b/);
  const vin = vinMatch ? vinMatch[0] : undefined;

  // 2. Extract Door-Jamb Payload ("never exceed 1650 lbs" or "payload: 1,650 lbs")
  const payloadMatch =
    rawText.match(/never\s+exceed\s+(\d{1,2},?\d{3})\s*(?:lbs?|pounds?)/i) ||
    rawText.match(/payload[:\s]+(\d{1,2},?\d{3})\s*(?:lbs?|pounds?)?/i);
  const payloadLbs = payloadMatch
    ? parseInt(payloadMatch[1].replace(/,/g, ""), 10)
    : undefined;

  // 3. Extract GVWR
  const gvwrMatch = rawText.match(/GVWR[:\s]+(\d{1,2},?\d{3})\s*(?:lbs?|lb)?/i);
  const gvwrLbs = gvwrMatch
    ? parseInt(gvwrMatch[1].replace(/,/g, ""), 10)
    : undefined;

  // 4. Direct decimal axle ratio mention (e.g. "3.73" or "4.10")
  const directRatioMatch = rawText.match(/\b(3\.\d{2}|4\.\d{2})\b/);

  // 5. Known OEM Axle & RPO Codes
  const matchedCodes = lookupOemCodes(rawText);
  const axleCodeMatch = matchedCodes.find((m) => m.category === "axle_ratio");
  const towPkgMatch = matchedCodes.find((m) => m.category === "tow_package");
  const hasBrakeController = matchedCodes.some((m) => m.hasBrakeController) || undefined;

  const axleRatio = axleCodeMatch?.axleRatio || directRatioMatch?.[1];
  const rpoCodes = matchedCodes.map((m) => m.code);

  const summaryParts: string[] = [];
  if (vin) summaryParts.push(`VIN ${vin}`);
  if (payloadLbs) summaryParts.push(`Door-Jamb Payload ${payloadLbs.toLocaleString()} lbs`);
  if (gvwrLbs) summaryParts.push(`GVWR ${gvwrLbs.toLocaleString()} lbs`);
  if (axleRatio) summaryParts.push(`Axle Ratio ${axleRatio}${axleCodeMatch ? ` (${axleCodeMatch.code})` : ""}`);
  if (towPkgMatch) summaryParts.push(towPkgMatch.label);

  return {
    source,
    vin,
    payloadLbs,
    gvwrLbs,
    axleCode: axleCodeMatch?.code,
    axleRatio,
    rpoCodes: rpoCodes.length > 0 ? rpoCodes : undefined,
    towPackageName: towPkgMatch?.towPackageHint,
    hasBrakeController,
    matchedCodes,
    confidence: summaryParts.length > 0 ? "high" : "low",
    summary:
      summaryParts.length > 0
        ? summaryParts.join(" • ")
        : "No recognized VIN, payload, or OEM tow package codes found.",
  };
}
