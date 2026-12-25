/**
 * Shared deterministic URL slugs, vehicle body-style classification,
 * tow-type normalization, and safety-first reverse trailer-to-vehicle matcher.
 */
import type { Trim, VehicleBodyStyle, Vehicles } from "@/app/lib/Types";

export type TowTypeKey = "conventional" | "weight_distributing" | "fifth_wheel" | "gooseneck";
export type ReverseSortKey = "capacity_desc" | "capacity_asc" | "headroom_best" | "year_desc" | "name_asc";

export const POPULAR_CAPACITY_TIERS = [
  2000, 3000, 3500, 5000, 6000, 7500, 8000, 10000, 12000, 15000, 20000,
] as const;

export const POPULAR_MAKES = [
  "Ford",
  "Chevrolet",
  "RAM",
  "GMC",
  "Toyota",
  "Jeep",
  "Nissan",
  "Honda",
  "Subaru",
  "Rivian",
] as const;

export const POPULAR_COMPARISONS: {
  slug: string;
  category: "half_ton" | "heavy_duty" | "midsize" | "suv" | "ev";
  items: { make: string; model: string }[];
}[] = [
  {
    slug: "ford-f-150-vs-chevrolet-silverado-1500",
    category: "half_ton",
    items: [
      { make: "Ford", model: "F-150" },
      { make: "Chevrolet", model: "Silverado 1500" },
    ],
  },
  {
    slug: "ford-f-150-vs-ram-1500",
    category: "half_ton",
    items: [
      { make: "Ford", model: "F-150" },
      { make: "RAM", model: "1500" },
    ],
  },
  {
    slug: "ford-f-150-vs-toyota-tundra",
    category: "half_ton",
    items: [
      { make: "Ford", model: "F-150" },
      { make: "Toyota", model: "Tundra" },
    ],
  },
  {
    slug: "chevrolet-silverado-1500-vs-gmc-sierra-1500",
    category: "half_ton",
    items: [
      { make: "Chevrolet", model: "Silverado 1500" },
      { make: "GMC", model: "Sierra 1500" },
    ],
  },
  {
    slug: "ram-1500-vs-toyota-tundra",
    category: "half_ton",
    items: [
      { make: "RAM", model: "1500" },
      { make: "Toyota", model: "Tundra" },
    ],
  },
  {
    slug: "ford-f-150-vs-ram-1500-vs-toyota-tundra",
    category: "half_ton",
    items: [
      { make: "Ford", model: "F-150" },
      { make: "RAM", model: "1500" },
      { make: "Toyota", model: "Tundra" },
    ],
  },
  {
    slug: "ford-f-250-vs-chevrolet-silverado-2500hd",
    category: "heavy_duty",
    items: [
      { make: "Ford", model: "F-250" },
      { make: "Chevrolet", model: "Silverado 2500HD" },
    ],
  },
  {
    slug: "ford-f-250-vs-ram-2500",
    category: "heavy_duty",
    items: [
      { make: "Ford", model: "F-250" },
      { make: "RAM", model: "2500" },
    ],
  },
  {
    slug: "ford-f-350-vs-ram-3500",
    category: "heavy_duty",
    items: [
      { make: "Ford", model: "F-350" },
      { make: "RAM", model: "3500" },
    ],
  },
  {
    slug: "toyota-tacoma-vs-ford-ranger",
    category: "midsize",
    items: [
      { make: "Toyota", model: "Tacoma" },
      { make: "Ford", model: "Ranger" },
    ],
  },
  {
    slug: "toyota-tacoma-vs-chevrolet-colorado",
    category: "midsize",
    items: [
      { make: "Toyota", model: "Tacoma" },
      { make: "Chevrolet", model: "Colorado" },
    ],
  },
  {
    slug: "jeep-gladiator-vs-toyota-tacoma",
    category: "midsize",
    items: [
      { make: "Jeep", model: "Gladiator" },
      { make: "Toyota", model: "Tacoma" },
    ],
  },
  {
    slug: "nissan-frontier-vs-honda-ridgeline",
    category: "midsize",
    items: [
      { make: "Nissan", model: "Frontier" },
      { make: "Honda", model: "Ridgeline" },
    ],
  },
  {
    slug: "chevrolet-tahoe-vs-ford-expedition",
    category: "suv",
    items: [
      { make: "Chevrolet", model: "Tahoe" },
      { make: "Ford", model: "Expedition" },
    ],
  },
  {
    slug: "toyota-sequoia-vs-chevrolet-suburban",
    category: "suv",
    items: [
      { make: "Toyota", model: "Sequoia" },
      { make: "Chevrolet", model: "Suburban" },
    ],
  },
  {
    slug: "jeep-grand-cherokee-vs-ford-explorer",
    category: "suv",
    items: [
      { make: "Jeep", model: "Grand Cherokee" },
      { make: "Ford", model: "Explorer" },
    ],
  },
  {
    slug: "toyota-4runner-vs-jeep-wrangler",
    category: "suv",
    items: [
      { make: "Toyota", model: "4Runner" },
      { make: "Jeep", model: "Wrangler" },
    ],
  },
  {
    slug: "kia-telluride-vs-honda-pilot",
    category: "suv",
    items: [
      { make: "Kia", model: "Telluride" },
      { make: "Honda", model: "Pilot" },
    ],
  },
  {
    slug: "subaru-outback-vs-toyota-rav4",
    category: "suv",
    items: [
      { make: "Subaru", model: "Outback" },
      { make: "Toyota", model: "RAV4" },
    ],
  },
  {
    slug: "rivian-r1t-vs-ford-f-150-lightning",
    category: "ev",
    items: [
      { make: "Rivian", model: "R1T" },
      { make: "Ford", model: "F-150 Lightning" },
    ],
  },
  {
    slug: "tesla-cybertruck-vs-rivian-r1t",
    category: "ev",
    items: [
      { make: "Tesla", model: "Cybertruck" },
      { make: "Rivian", model: "R1T" },
    ],
  },
  {
    slug: "tesla-model-y-vs-rivian-r1s",
    category: "ev",
    items: [
      { make: "Tesla", model: "Model Y" },
      { make: "Rivian", model: "R1S" },
    ],
  },
];

/** Converts a make, model, or label into a clean, deterministic URL slug. */
export function toSlug(value: string): string {
  return String(value || "")
    .trim()
    .replace(/&/g, " and ")
    .replace(/['"`]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function makePagePath(make: string): string {
  return `/vehicles/${toSlug(make)}`;
}

export function modelPagePath(make: string, model: string): string {
  return `/vehicles/${toSlug(make)}/${toSlug(model)}`;
}

export function vehiclePagePath(make: string, model: string, year: number | string): string {
  return `/vehicles/${toSlug(make)}/${toSlug(model)}/${year}`;
}

export function towCapacityPath(lbs: number): string {
  return `/tow-capacity/${Math.max(500, Math.round(lbs))}`;
}

export interface CompareSlugTarget {
  make: string;
  model: string;
  year?: number;
}

export function compareSlugForItems(items: CompareSlugTarget[]): string {
  return items
    .slice(0, 3)
    .map((item) => {
      const base = `${toSlug(item.make)}-${toSlug(item.model)}`;
      return item.year ? `${item.year}-${base}` : base;
    })
    .join("-vs-");
}

export function comparePagePath(items: CompareSlugTarget[]): string {
  if (!items.length) return "/compare";
  return `/compare/${compareSlugForItems(items)}`;
}

export interface ParsedComparePart {
  raw: string;
  year?: number;
  makeModelSlug: string;
}

/** Splits a `/compare/[slug]` string on `-vs-` into 1..3 candidate vehicle parts. */
export function parseCompareSlug(slug: string): ParsedComparePart[] {
  const clean = decodeURIComponent(String(slug || "")).trim().toLowerCase();
  if (!clean) return [];
  const rawParts = clean.split("-vs-").filter(Boolean).slice(0, 3);
  return rawParts.map((part) => {
    const yearMatch = part.match(/^((?:199|20[0-3])\d)-(.+)$/);
    if (yearMatch) {
      return {
        raw: part,
        year: Number(yearMatch[1]),
        makeModelSlug: yearMatch[2],
      };
    }
    return { raw: part, makeModelSlug: part };
  });
}

const EV_PATTERNS = [
  "cybertruck", "lightning", "silverado ev", "hummer ev", "r1t", "r1s",
  "model x", "model y", "model 3", "model s", "ev9", "ev6", "mach-e",
  "e-tron", "lyriq", "blazer ev", "equinox ev", "ioniq", "id.4", "bz4x",
  "solterra", "polestar", "lucid", "ex90", "ex30", "prologue", "zdx",
];

const TRUCK_PATTERNS = [
  "f-150", "f-250", "f-350", "f-450", "super duty", "silverado", "sierra",
  "tundra", "tacoma", "colorado", "canyon", "ranger", "maverick", "santa cruz",
  "cybertruck", "r1t", "titan", "frontier", "ridgeline", "gladiator",
  "avalanche", "dakota", "b-series", "raider", "hummer ev pickup",
  "ram 1500", "ram 2500", "ram 3500", "1500", "2500", "3500", "s-10", "sonoma",
  "b2300", "b3000", "b4000", "comanche", "sport trac", "blackwood", "mark lt",
];

const VAN_PATTERNS = [
  "sienna", "odyssey", "pacifica", "carnival", "sedona", "caravan", "grand caravan",
  "town & country", "town and country", "express", "savana", "transit", "sprinter",
  "promaster", "metris", "eurovan", "econoline", "e-150", "e-250", "e-350",
  "quest", "uplander", "venture", "montana", "silhouette", "astro", "safari",
  "nv1500", "nv2500", "nv3500", "nv200", "voyager", "windstar", "freestar",
];

const COMPACT_PATTERNS = [
  "corolla", "civic", "camry", "accord", "jetta", "golf", "impreza", "wrx",
  "sentra", "elantra", "forte", "prius", "a4", "a6", "a3", "a5", "3 series",
  "3-series", "5 series", "5-series", "mazda3", "mazda6", "v60", "s60", "s40",
  "s80", "focus", "fusion", "malibu", "cruze", "impala", "altima", "maxima",
  "legacy", "optima", "k5", "sonata", "integra", "tl", "ilx", "rl", "is", "es",
  "c-class", "e-class", "300", "charger", "challenger", "mustang", "fit",
  "yaris", "versa", "passat", "cc", "beetle", "cooper", "mini", "ts", "tsx",
  "g35", "g37", "q50", "ct4", "ct5", "ats", "cts", "lesabre", "lacrosse", "regal",
];

export function classifyVehicleBodyStyle(
  make: string,
  model: string,
  trims?: Trim[]
): { bodyStyle: VehicleBodyStyle; isEv: boolean } {
  const mk = make.toLowerCase();
  const md = model.toLowerCase();
  const full = `${mk} ${md}`;

  const isEvBrand = mk === "tesla" || mk === "rivian" || mk === "lucid" || mk === "polestar";
  const isEvModel = EV_PATTERNS.some((p) => full.includes(p));
  const isEvTrim = (trims || []).some((t) => {
    const e = `${t.TrimName || ""} ${t.Engine || ""}`.toLowerCase();
    return (
      e.includes("electric motor") ||
      e.includes("battery electric") ||
      e.includes("dual-motor ev") ||
      e.includes("tri-motor") ||
      e.includes("quad-motor")
    );
  });
  const isEv = isEvBrand || isEvModel || isEvTrim;

  if (VAN_PATTERNS.some((p) => md.includes(p))) {
    return { bodyStyle: "van", isEv };
  }
  if (
    mk === "ram" ||
    TRUCK_PATTERNS.some((p) => {
      if (p === "1500" || p === "2500" || p === "3500") {
        return md === p || md.startsWith(`${p} `) || md.includes(` ${p}`);
      }
      return md.includes(p);
    })
  ) {
    return { bodyStyle: "truck", isEv };
  }
  if (isEv && !md.includes("r1s") && !md.includes("model x") && !md.includes("model y") && !md.includes("ev9") && !md.includes("e-tron") && !md.includes("lyriq") && !md.includes("ex90")) {
    return { bodyStyle: "ev", isEv: true };
  }
  if (COMPACT_PATTERNS.some((p) => md === p || md.startsWith(`${p} `) || md.includes(` ${p}`))) {
    return { bodyStyle: "compact", isEv };
  }
  return { bodyStyle: "suv", isEv };
}

export function normalizeTowTypeKey(raw?: string | null): TowTypeKey {
  const str = String(raw || "").trim();
  if (!str) return "conventional";

  const explicitMatch = str.match(/Tow Type:\s*([^;]+)/i);
  const candidate = (explicitMatch ? explicitMatch[1] : str).trim().toLowerCase();

  // If no explicit `Tow Type:` prefix was present, only classify as non-conventional
  // when the value itself is a structured TowType label (not free-text prose notes).
  if (!explicitMatch) {
    if (/^gooseneck(?:\s*\/\s*(?:5th|fifth)[\s_-]*wheel)?$/.test(candidate)) return "gooseneck";
    if (/^(?:5th|fifth)[\s_-]*wheel(?:\s*\/\s*gooseneck)?$/.test(candidate)) return "fifth_wheel";
    if (/^(?:bumper pull\s*[-–]\s*)?(?:weight[\s_-]*distributing|wdh)$/.test(candidate)) {
      return "weight_distributing";
    }
    return "conventional";
  }

  if (candidate.includes("gooseneck")) return "gooseneck";
  if (candidate.includes("fifth") || candidate.includes("5th")) return "fifth_wheel";
  if (candidate.includes("weight distributing") || candidate.includes("weight_distributing") || candidate.includes("wdh")) {
    return "weight_distributing";
  }
  return "conventional";
}

export function normalizeDrivetrainKey(raw?: string | null): string {
  const low = String(raw || "").toLowerCase();
  if (low.includes("4wd") || low.includes("4x4") || low.includes("four wheel") || low.includes("4 wheel")) return "4WD";
  if (low.includes("awd") || low.includes("all wheel") || low.includes("all-wheel") || low.includes("quattro") || low.includes("4matic") || low.includes("xdrive") || low.includes("sh-awd") || low.includes("s-awc")) return "AWD";
  if (low.includes("rwd") || low.includes("rear wheel") || low.includes("rear-wheel")) return "RWD";
  if (low.includes("fwd") || low.includes("front wheel") || low.includes("front-wheel")) return "FWD";
  if (low.includes("2wd") || low.includes("2 wheel")) return "2WD";
  return "Standard";
}

export interface TrimCapacitySummary {
  capacity: number;
  towType: TowTypeKey;
  drivetrain: string;
}

export interface VehicleSummary {
  year: number;
  make: string;
  model: string;
  makeSlug: string;
  modelSlug: string;
  bodyStyle: VehicleBodyStyle;
  isEv: boolean;
  minCapacity: number;
  maxCapacity: number;
  conventionalMax: number;
  fifthWheelMax: number;
  gooseneckMax: number;
  trimCount: number;
  towTypes: TowTypeKey[];
  drivetrains: string[];
  trims: TrimCapacitySummary[];
}

export function buildVehicleSummary(v: Vehicles): VehicleSummary {
  const { bodyStyle, isEv } = classifyVehicleBodyStyle(v.Make, v.Model, v.Trim);
  const trimSummaries: TrimCapacitySummary[] = [];
  const towTypeSet = new Set<TowTypeKey>();
  const dtSet = new Set<string>();

  let minCapacity = Infinity;
  let maxCapacity = 0;
  let conventionalMax = 0;
  let fifthWheelMax = 0;
  let gooseneckMax = 0;

  for (const t of v.Trim || []) {
    const cap = Number(t["Max Towing Capacity"]) || 0;
    if (cap <= 0) continue;
    const tt = normalizeTowTypeKey(t.TowType || t.Notes);
    const dt = normalizeDrivetrainKey(t.Drivetrain);

    trimSummaries.push({ capacity: cap, towType: tt, drivetrain: dt });
    towTypeSet.add(tt);
    if (dt !== "Standard") dtSet.add(dt);

    if (cap < minCapacity) minCapacity = cap;
    if (cap > maxCapacity) maxCapacity = cap;
    if ((tt === "conventional" || tt === "weight_distributing") && cap > conventionalMax) conventionalMax = cap;
    if (tt === "fifth_wheel" && cap > fifthWheelMax) fifthWheelMax = cap;
    if (tt === "gooseneck" && cap > gooseneckMax) gooseneckMax = cap;
  }

  return {
    year: v.Year,
    make: v.Make,
    model: v.Model,
    makeSlug: toSlug(v.Make),
    modelSlug: toSlug(v.Model),
    bodyStyle,
    isEv,
    minCapacity: minCapacity === Infinity ? 0 : minCapacity,
    maxCapacity,
    conventionalMax: conventionalMax || maxCapacity,
    fifthWheelMax,
    gooseneckMax,
    trimCount: trimSummaries.length,
    towTypes: Array.from(towTypeSet),
    drivetrains: Array.from(dtSet),
    trims: trimSummaries,
  };
}

export interface ReverseSearchCriteria {
  trailerWeight: number;
  safetyRule?: "80" | "raw";
  towType?: "all" | TowTypeKey;
  bodyStyle?: "all" | VehicleBodyStyle;
  drivetrain?: string;
  make?: string;
  minYear?: number;
  maxYear?: number;
  sort?: ReverseSortKey;
  groupBy?: "model" | "year";
  page?: number;
  limit?: number;
}

export interface ReverseSearchMatch {
  year: number;
  minYear: number;
  maxYear: number;
  yearsCount: number;
  make: string;
  model: string;
  makeSlug: string;
  modelSlug: string;
  bodyStyle: VehicleBodyStyle;
  isEv: boolean;
  minCapacity: number;
  maxCapacity: number;
  safe80Capacity: number;
  headroomLbs: number;
  qualifyingTrims: number;
  totalTrims: number;
  allTrimsQualify: boolean;
  towTypes: TowTypeKey[];
  drivetrains: string[];
  detailPath: string;
}

export interface ReverseSearchOutput {
  trailerWeight: number;
  requiredCapacityLbs: number;
  safetyMode: "80" | "raw";
  totalMatches: number;
  page: number;
  totalPages: number;
  facets: {
    makes: string[];
    bodyStyles: VehicleBodyStyle[];
    towTypes: TowTypeKey[];
    drivetrains: string[];
  };
  results: ReverseSearchMatch[];
}

/**
 * Pure, deterministic reverse trailer-to-vehicle matcher supporting 80% safety margin,
 * tow type, body style, drivetrain, year range, make, grouping, sorting, and pagination.
 */
export function filterVehiclesForTrailer(
  summaries: VehicleSummary[],
  criteria: ReverseSearchCriteria
): ReverseSearchOutput {
  const trailerWeight = Math.max(500, Math.round(criteria.trailerWeight));
  const safetyMode: "80" | "raw" = criteria.safetyRule === "raw" ? "raw" : "80";
  const requiredCapacityLbs = safetyMode === "80" ? Math.ceil(trailerWeight / 0.8) : trailerWeight;
  const towTypeFilter = criteria.towType && criteria.towType !== "all" ? criteria.towType : null;
  const bodyFilter = criteria.bodyStyle && criteria.bodyStyle !== "all" ? criteria.bodyStyle : null;
  const dtFilter = criteria.drivetrain && criteria.drivetrain.toLowerCase() !== "all" ? criteria.drivetrain.toUpperCase() : null;
  const makeFilter = criteria.make?.trim().toLowerCase() || null;
  const groupBy = criteria.groupBy === "year" ? "year" : "model";
  const sort: ReverseSortKey = criteria.sort || "capacity_desc";
  const limit = Math.min(100, Math.max(1, criteria.limit || 25));

  const facetMakes = new Set<string>();
  const facetBodies = new Set<VehicleBodyStyle>();
  const facetTowTypes = new Set<TowTypeKey>();
  const facetDrivetrains = new Set<string>();

  type CandidateYearRow = {
    summary: VehicleSummary;
    qualifyingTrims: TrimCapacitySummary[];
    minCap: number;
    maxCap: number;
  };

  const yearMatches: CandidateYearRow[] = [];

  for (const s of summaries) {
    if (criteria.minYear && s.year < criteria.minYear) continue;
    if (criteria.maxYear && s.year > criteria.maxYear) continue;

    // First check trims matching weight + towType (for broad facet discovery before make/body/drivetrain narrowing)
    const weightAndTowTrims = s.trims.filter((tr) => {
      if (tr.capacity < requiredCapacityLbs) return false;
      if (towTypeFilter && tr.towType !== towTypeFilter) return false;
      return true;
    });
    if (weightAndTowTrims.length === 0) continue;

    facetMakes.add(s.make);
    facetBodies.add(s.bodyStyle);
    if (s.isEv) facetBodies.add("ev");
    for (const tr of weightAndTowTrims) {
      facetTowTypes.add(tr.towType);
      if (tr.drivetrain !== "Standard") facetDrivetrains.add(tr.drivetrain);
    }

    if (makeFilter && s.make.toLowerCase() !== makeFilter && s.makeSlug !== makeFilter) continue;
    if (bodyFilter) {
      if (bodyFilter === "ev") {
        if (!s.isEv) continue;
      } else if (s.bodyStyle !== bodyFilter) {
        continue;
      }
    }

    const qualifying = dtFilter
      ? weightAndTowTrims.filter((tr) => tr.drivetrain.toUpperCase() === dtFilter)
      : weightAndTowTrims;
    if (qualifying.length === 0) continue;

    let minCap = Infinity;
    let maxCap = 0;
    for (const tr of qualifying) {
      if (tr.capacity < minCap) minCap = tr.capacity;
      if (tr.capacity > maxCap) maxCap = tr.capacity;
    }

    yearMatches.push({
      summary: s,
      qualifyingTrims: qualifying,
      minCap: minCap === Infinity ? s.minCapacity : minCap,
      maxCap,
    });
  }

  let rows: ReverseSearchMatch[];

  if (groupBy === "year") {
    rows = yearMatches.map(({ summary: s, qualifyingTrims, minCap, maxCap }) => {
      const safe80 = Math.round(maxCap * 0.8);
      return {
        year: s.year,
        minYear: s.year,
        maxYear: s.year,
        yearsCount: 1,
        make: s.make,
        model: s.model,
        makeSlug: s.makeSlug,
        modelSlug: s.modelSlug,
        bodyStyle: s.bodyStyle,
        isEv: s.isEv,
        minCapacity: minCap,
        maxCapacity: maxCap,
        safe80Capacity: safe80,
        headroomLbs: (safetyMode === "80" ? safe80 : maxCap) - trailerWeight,
        qualifyingTrims: qualifyingTrims.length,
        totalTrims: s.trimCount,
        allTrimsQualify: qualifyingTrims.length === s.trimCount && s.trimCount > 0,
        towTypes: Array.from(new Set(qualifyingTrims.map((t) => t.towType))),
        drivetrains: Array.from(new Set(qualifyingTrims.map((t) => t.drivetrain).filter((d) => d !== "Standard"))),
        detailPath: `${vehiclePagePath(s.make, s.model, s.year)}?trailerWeight=${trailerWeight}`,
      };
    });
  } else {
    const grouped = new Map<
      string,
      {
        make: string;
        model: string;
        makeSlug: string;
        modelSlug: string;
        bodyStyle: VehicleBodyStyle;
        isEv: boolean;
        minYear: number;
        maxYear: number;
        years: Set<number>;
        minCap: number;
        maxCap: number;
        qualifyingTrims: number;
        totalTrims: number;
        towTypes: Set<TowTypeKey>;
        drivetrains: Set<string>;
      }
    >();

    for (const { summary: s, qualifyingTrims, minCap, maxCap } of yearMatches) {
      const key = `${s.makeSlug}__${s.modelSlug}`;
      const existing = grouped.get(key);
      if (!existing) {
        grouped.set(key, {
          make: s.make,
          model: s.model,
          makeSlug: s.makeSlug,
          modelSlug: s.modelSlug,
          bodyStyle: s.bodyStyle,
          isEv: s.isEv,
          minYear: s.year,
          maxYear: s.year,
          years: new Set([s.year]),
          minCap,
          maxCap,
          qualifyingTrims: qualifyingTrims.length,
          totalTrims: s.trimCount,
          towTypes: new Set(qualifyingTrims.map((t) => t.towType)),
          drivetrains: new Set(qualifyingTrims.map((t) => t.drivetrain).filter((d) => d !== "Standard")),
        });
      } else {
        if (s.year < existing.minYear) existing.minYear = s.year;
        if (s.year > existing.maxYear) existing.maxYear = s.year;
        existing.years.add(s.year);
        if (minCap < existing.minCap) existing.minCap = minCap;
        if (maxCap > existing.maxCap) existing.maxCap = maxCap;
        existing.qualifyingTrims += qualifyingTrims.length;
        existing.totalTrims += s.trimCount;
        if (s.isEv) existing.isEv = true;
        for (const tr of qualifyingTrims) {
          existing.towTypes.add(tr.towType);
          if (tr.drivetrain !== "Standard") existing.drivetrains.add(tr.drivetrain);
        }
      }
    }

    rows = Array.from(grouped.values()).map((g) => {
      const safe80 = Math.round(g.maxCap * 0.8);
      return {
        year: g.maxYear,
        minYear: g.minYear,
        maxYear: g.maxYear,
        yearsCount: g.years.size,
        make: g.make,
        model: g.model,
        makeSlug: g.makeSlug,
        modelSlug: g.modelSlug,
        bodyStyle: g.bodyStyle,
        isEv: g.isEv,
        minCapacity: g.minCap,
        maxCapacity: g.maxCap,
        safe80Capacity: safe80,
        headroomLbs: (safetyMode === "80" ? safe80 : g.maxCap) - trailerWeight,
        qualifyingTrims: g.qualifyingTrims,
        totalTrims: g.totalTrims,
        allTrimsQualify: g.qualifyingTrims === g.totalTrims && g.totalTrims > 0,
        towTypes: Array.from(g.towTypes),
        drivetrains: Array.from(g.drivetrains),
        detailPath: `${vehiclePagePath(g.make, g.model, g.maxYear)}?trailerWeight=${trailerWeight}`,
      };
    });
  }

  const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
  const sorted = rows.toSorted((a, b) => {
    switch (sort) {
      case "capacity_asc":
        return a.maxCapacity - b.maxCapacity || b.year - a.year;
      case "headroom_best":
        return a.headroomLbs - b.headroomLbs || b.year - a.year;
      case "year_desc":
        return b.year - a.year || b.maxCapacity - a.maxCapacity;
      case "name_asc":
        return collator.compare(`${a.make} ${a.model}`, `${b.make} ${b.model}`) || b.year - a.year;
      case "capacity_desc":
      default:
        return b.maxCapacity - a.maxCapacity || b.year - a.year || collator.compare(`${a.make} ${a.model}`, `${b.make} ${b.model}`);
    }
  });

  const totalMatches = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalMatches / limit));
  const page = Math.min(totalPages, Math.max(1, criteria.page || 1));
  const start = (page - 1) * limit;

  return {
    trailerWeight,
    requiredCapacityLbs,
    safetyMode,
    totalMatches,
    page,
    totalPages,
    facets: {
      makes: Array.from(facetMakes).sort((a, b) => collator.compare(a, b)),
      bodyStyles: Array.from(facetBodies).sort(),
      towTypes: Array.from(facetTowTypes),
      drivetrains: Array.from(facetDrivetrains).sort(),
    },
    results: sorted.slice(start, start + limit),
  };
}
