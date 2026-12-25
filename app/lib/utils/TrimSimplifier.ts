/**
 * Smart Multi-Package Trim Simplifier & Adaptive Question Engine.
 * Turns vehicles with dozens/hundreds of tow package trims (e.g., 115 F-150 configs)
 * into a simple, progressive Q&A with a conservative safe-default range when unsure.
 */

import type { Trim } from "../Types";

export type QuestionDimension =
  | "drivetrain"
  | "engine"
  | "cabBed"
  | "towType"
  | "towPackage"
  | "axleRatio";

export interface ParsedTrim {
  raw: Trim;
  index: number;
  capacity: number;
  drivetrain: string;
  engine: string;
  cabBed: string;
  towType: string;
  towPackage: string;
  axleRatio: string;
}

export interface AdaptiveQuestion {
  dimension: QuestionDimension;
  label: string;
  helperText: string;
  isTechnical: boolean; // True for Tow Package / Axle Ratio -> shows "Scan with Camera" & "I'm not sure"
  options: {
    value: string;
    count: number;
    minCap: number;
    maxCap: number;
  }[];
}

export type WizardAnswers = Partial<Record<QuestionDimension, string>>; // value or "unsure"

export interface SimplificationSummary {
  totalTrims: number;
  matchingTrims: ParsedTrim[];
  conservativeMinCapacity: number;
  potentialMaxCapacity: number;
  isExactMatch: boolean;
  upgradeSummary: string | null;
  differingDimensions: QuestionDimension[];
  questions: AdaptiveQuestion[];
  nextQuestion: AdaptiveQuestion | null;
}

const QUESTION_META: Record<
  QuestionDimension,
  { label: string; helperText: string; isTechnical: boolean }
> = {
  drivetrain: {
    label: "1. Drivetrain (2WD / 4WD / AWD)",
    helperText: "Check your shift selector or rear badge.",
    isTechnical: false,
  },
  engine: {
    label: "2. Engine Size",
    helperText: "Found on your window sticker, under-hood label, or VIN.",
    isTechnical: false,
  },
  cabBed: {
    label: "3. Cab, Bed & Rear Wheel Style",
    helperText: "Select your cab doors, bed length, or dual rear wheel setup.",
    isTechnical: false,
  },
  towType: {
    label: "4. Hitch / Trailer Connection Type",
    helperText: "Standard bumper-pull hitch vs. in-bed Gooseneck or 5th-Wheel.",
    isTechnical: false,
  },
  towPackage: {
    label: "5. Factory Tow Package",
    helperText: "Check your window sticker / glovebox RPO codes or scan with the Camera Scanner.",
    isTechnical: true,
  },
  axleRatio: {
    label: "6. Rear Axle Ratio",
    helperText: "Listed on your driver door-jamb sticker (AXLE code) or scan with the Camera Scanner.",
    isTechnical: true,
  },
};

const DIMENSION_ORDER: QuestionDimension[] = [
  "drivetrain",
  "engine",
  "cabBed",
  "towType",
  "towPackage",
  "axleRatio",
];

function extractNoteField(notes: string, prefix: string): string {
  const regex = new RegExp(`${prefix}:\\s*([^;.]+)`, "i");
  const m = notes.match(regex);
  return m ? m[1].trim() : "";
}

function normalizeTowType(raw: string): string {
  const lower = raw.toLowerCase();
  if (!lower) return "Standard Conventional";
  if (lower.includes("gooseneck")) return "Gooseneck";
  if (lower.includes("5th") || lower.includes("fifth")) return "5th-Wheel";
  if (lower.includes("weight distributing")) return "Bumper Pull (Weight Distributing)";
  if (lower.includes("bumper")) return "Bumper Pull (Conventional)";
  return raw;
}

function extractCabBed(trimName: string, engine: string): string {
  let cleaned = trimName;
  if (engine) {
    cleaned = cleaned.replace(engine, "");
  }
  // Remove trailing drivetrain parentheses like "(4WD)" or "(RWD)"
  cleaned = cleaned.replace(/\((4WD|2WD|RWD|AWD|FWD|2 Wheel Drive|Not Available)\)/gi, "");
  cleaned = cleaned.replace(/\s+/g, " ").trim();
  if (!cleaned || cleaned.length < 2) return "Standard Configuration";
  return cleaned;
}

function extractAxleFallback(trimName: string, notes: string): string {
  const combined = `${trimName} ${notes}`;
  const m = combined.match(/\b([234]\.\d{2})\s*(?:rear\s+)?axle\b/i) || combined.match(/axle\s*(?:ratio)?\s*[:\s]\s*([234]\.\d{2})\b/i);
  return m ? m[1] : "";
}

function extractTowPackageFallback(trimName: string, notes: string): string {
  const combined = `${trimName} ${notes}`;
  const patterns = [
    /\b(Max Trailer Tow(?:ing)? Package)\b/i,
    /\b(Max Trailering Package)\b/i,
    /\b(Heavy[- ]Duty (?:Trailer )?Tow(?:ing)? Package)\b/i,
    /\b(4K Tow Package)\b/i,
    /\b(Tow\/Haul Package(?:\s*\([^)]+\))?)\b/i,
    /\b(Factory Tow(?:ing)? Package)\b/i,
    /\b(Trailer Tow (?:Package|Group))\b/i,
    /\b(Trailering (?:Equipment )?Package)\b/i,
    /\b(Max Tow(?:ing)? Package)\b/i,
    /\b(Tow Package)\b/i,
  ];
  for (const re of patterns) {
    const m = combined.match(re);
    if (m) return m[1];
  }
  return "";
}

export function parseTrims(trims: Trim[]): ParsedTrim[] {
  return trims.map((raw, index) => {
    const notes = raw.Notes || "";
    const trimName = raw.TrimName || "";
    const engine = (raw.Engine || "Standard").trim();
    const drivetrain = (raw.Drivetrain || "Standard").trim();
    const rawTowType = (raw.TowType || "").trim() || extractNoteField(notes, "Tow Type");
    const rawAxle = (
      (raw.AxleRatio || "").trim() ||
      extractNoteField(notes, "Axle Ratio") ||
      extractAxleFallback(trimName, notes)
    ).replace(/(\d),(\d{2})\b/g, "$1.$2");
    const rawRequires = extractNoteField(notes, "Requires") || extractTowPackageFallback(trimName, notes);

    return {
      raw,
      index,
      capacity: Number(raw["Max Towing Capacity"]) || 0,
      drivetrain,
      engine,
      cabBed: extractCabBed(trimName, engine),
      towType: normalizeTowType(rawTowType),
      towPackage: rawRequires || "Standard Equipment",
      axleRatio: rawAxle || "Standard",
    };
  });
}

function filterByAnswers(parsed: ParsedTrim[], answers: WizardAnswers): ParsedTrim[] {
  return parsed.filter((item) => {
    for (const dim of DIMENSION_ORDER) {
      const ans = answers[dim];
      if (!ans || ans === "unsure") continue;
      if (item[dim].toLowerCase() !== ans.toLowerCase()) {
        return false;
      }
    }
    return true;
  });
}

/**
 * Evaluate current answers against all vehicle trims and return:
 * - Adaptive questions (only dimensions that actually differentiate remaining trims)
 * - Conservative safe-default capacity + potential max capacity
 * - Plain-English upgrade explanation when unsure
 */
export function simplifyVehicleTrims(
  trims: Trim[],
  answers: WizardAnswers = {}
): SimplificationSummary {
  const allParsed = parseTrims(trims);
  const matchingTrims = filterByAnswers(allParsed, answers);
  const activeSet = matchingTrims.length > 0 ? matchingTrims : allParsed;

  const capacities = activeSet.map((t) => t.capacity).filter((c) => c > 0);
  const conservativeMinCapacity = capacities.length > 0 ? Math.min(...capacities) : 0;
  const potentialMaxCapacity = capacities.length > 0 ? Math.max(...capacities) : 0;

  // Build adaptive questions for dimensions with >1 unique option in the current narrowed set
  const questions: AdaptiveQuestion[] = [];
  const differingDimensions: QuestionDimension[] = [];

  for (const dim of DIMENSION_ORDER) {
    // Compute options based on answers to all *other* dimensions so users can change an answer cleanly
    const otherAnswers: WizardAnswers = { ...answers };
    delete otherAnswers[dim];
    const pool = filterByAnswers(allParsed, otherAnswers);

    const groups = new Map<string, ParsedTrim[]>();
    for (const item of pool) {
      const val = item[dim];
      const existing = groups.get(val) || [];
      existing.push(item);
      groups.set(val, existing);
    }

    if (groups.size > 1) {
      const meta = QUESTION_META[dim];
      const options = Array.from(groups.entries())
        .map(([value, items]) => ({
          value,
          count: items.length,
          minCap: Math.min(...items.map((i) => i.capacity)),
          maxCap: Math.max(...items.map((i) => i.capacity)),
        }))
        .sort((a, b) => b.maxCap - a.maxCap);

      questions.push({
        dimension: dim,
        label: meta.label,
        helperText: meta.helperText,
        isTechnical: meta.isTechnical,
        options,
      });

      // Check if remaining activeSet still differs on this dimension
      const activeUnique = new Set(activeSet.map((i) => i[dim]));
      if (activeUnique.size > 1) {
        differingDimensions.push(dim);
      }
    }
  }

  // Find the first unanswered differentiating question
  const nextQuestion =
    questions.find((q) => !answers[q.dimension] && differingDimensions.includes(q.dimension)) ||
    null;

  // Build 1-line explanation of what unlocks the highest capacity when min < max
  let upgradeSummary: string | null = null;
  if (potentialMaxCapacity > conservativeMinCapacity && activeSet.length > 1) {
    const topTrim = activeSet.toSorted((a, b) => b.capacity - a.capacity)[0];
    const reasons: string[] = [];
    if (differingDimensions.includes("towPackage") && topTrim.towPackage !== "Standard Equipment") {
      reasons.push(topTrim.towPackage);
    }
    if (differingDimensions.includes("axleRatio") && topTrim.axleRatio !== "Standard") {
      reasons.push(`${topTrim.axleRatio} axle ratio`);
    }
    if (differingDimensions.includes("towType")) {
      reasons.push(topTrim.towType);
    }
    if (differingDimensions.includes("engine")) {
      reasons.push(topTrim.engine);
    }
    if (reasons.length > 0) {
      upgradeSummary = `Up to ${potentialMaxCapacity.toLocaleString()} lbs requires: ${reasons.join(" + ")}.`;
    } else {
      upgradeSummary = `Higher ${potentialMaxCapacity.toLocaleString()} lbs rating depends on specific cab/bed and factory package.`;
    }
  }

  const isExactMatch =
    activeSet.length === 1 || conservativeMinCapacity === potentialMaxCapacity;

  return {
    totalTrims: allParsed.length,
    matchingTrims: activeSet,
    conservativeMinCapacity,
    potentialMaxCapacity,
    isExactMatch,
    upgradeSummary,
    differingDimensions,
    questions,
    nextQuestion,
  };
}
