/**
 * Brand-nickname & punctuation-normalized vehicle search matcher for Quick Search.
 *
 * Maps common automotive nicknames (e.g. "chevy" -> "chevrolet", "vw" -> "volkswagen",
 * "merc"/"benz" -> "mercedes-benz", "bimmer" -> "bmw", "dodge ram" -> "ram") and
 * normalizes hyphens/spaces (e.g. "f150" -> "f-150", "crv" -> "cr-v", "rav 4" -> "rav4")
 * so both live typing and Popular quick-select pills resolve reliably.
 */
import type { Vehicles } from "@/app/lib/Types";

/** Multi-word phrase replacements applied before token splitting. */
const PHRASE_ALIASES: [RegExp, string][] = [
  [/\bdodge\s+ram\b/g, "ram"],
  [/\bmercedes\s*[-]?\s*benz\b/g, "mercedes-benz"],
  [/\bmerc\s+benz\b/g, "mercedes-benz"],
  [/\bland\s*rover\b/g, "land rover"],
  [/\bland\s*cruiser\b/g, "land cruiser"],
  [/\bgrand\s*cherokee\b/g, "grand cherokee"],
  [/\bsuper\s*duty\b/g, "super duty"],
  [/\bg\s*[-]?\s*wag[oe]n\b/g, "g-class"],
  [/\bg\s+class\b/g, "g-class"],
  [/\bf\s+150\b/g, "f-150"],
  [/\bf\s+250\b/g, "f-250"],
  [/\bf\s+350\b/g, "f-350"],
  [/\bcr\s+v\b/g, "cr-v"],
  [/\bhr\s+v\b/g, "hr-v"],
  [/\bcx\s+90\b/g, "cx-90"],
  [/\bcx\s+50\b/g, "cx-50"],
  [/\bcx\s+5\b/g, "cx-5"],
  [/\brav\s+4\b/g, "rav4"],
  [/\b4\s+runner\b/g, "4runner"],
  [/\bmodel\s*3\b/g, "model 3"],
  [/\bmodel\s*y\b/g, "model y"],
  [/\bmodel\s*x\b/g, "model x"],
  [/\bmodel\s*s\b/g, "model s"],
  [/\b3\s*series\b/g, "3 series"],
];

/** Exact single-token brand & model nickname expansions. */
export const BRAND_ALIASES: Record<string, string> = {
  chevy: "chevrolet",
  chev: "chevrolet",
  vw: "volkswagen",
  volks: "volkswagen",
  vdub: "volkswagen",
  merc: "mercedes-benz",
  mercedes: "mercedes-benz",
  benz: "mercedes-benz",
  mb: "mercedes-benz",
  mbenz: "mercedes-benz",
  bimmer: "bmw",
  beemer: "bmw",
  subie: "subaru",
  suby: "subaru",
  yota: "toyota",
  toyo: "toyota",
  rover: "land rover",
  landrover: "land rover",
  lr: "land rover",
  caddy: "cadillac",
  cadi: "cadillac",
  gwagon: "g-class",
  gwagen: "g-class",
  superduty: "super duty",
};

const stripPunct = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
const spacePunct = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Expands brand nicknames and phrase aliases in a user search string into
 * normalized search tokens.
 */
export function normalizeSearchTokens(rawQuery: string): string[] {
  let normalized = rawQuery.trim().toLowerCase();
  if (!normalized) return [];

  for (const [pattern, replacement] of PHRASE_ALIASES) {
    normalized = normalized.replace(pattern, replacement);
  }

  const expanded: string[] = [];
  for (const rawTok of normalized.split(/\s+/)) {
    if (!rawTok) continue;
    const alias = BRAND_ALIASES[rawTok] ?? BRAND_ALIASES[stripPunct(rawTok)];
    if (alias) {
      expanded.push(...alias.split(/\s+/));
    } else {
      expanded.push(rawTok);
    }
  }
  return expanded;
}

interface SearchHaystack {
  raw: string;
  spaced: string;
  words: Set<string>;
  compactFields: string[];
}

function buildHaystack(parts: string[]): SearchHaystack {
  const joined = parts.join(" ").toLowerCase();
  const spaced = spacePunct(joined);
  const words = new Set(spaced.split(/\s+/).filter(Boolean));
  const compactFields = new Set<string>();
  for (const part of parts) {
    const whole = stripPunct(part);
    if (whole) compactFields.add(whole);
    for (const word of part.split(/\s+/)) {
      const w = stripPunct(word);
      if (w) compactFields.add(w);
    }
  }
  return {
    raw: joined,
    spaced,
    words,
    compactFields: Array.from(compactFields),
  };
}

function tokensMatchHaystack(tokens: string[], hay: SearchHaystack): boolean {
  return tokens.every((tok) => {
    const compactTok = stripPunct(tok);
    if (compactTok.length <= 1) {
      return compactTok.length === 1 && hay.words.has(compactTok);
    }
    if (hay.raw.includes(tok)) return true;
    const spacedTok = spacePunct(tok);
    if (spacedTok && hay.spaced.includes(spacedTok)) return true;
    if (compactTok.length >= 2 && hay.compactFields.some((f) => f.includes(compactTok))) {
      return true;
    }
    return false;
  });
}

/**
 * Checks whether a catalog vehicle matches a Quick Search query, honoring
 * brand nicknames (e.g. "chevy") and hyphen/space normalization (e.g. "f150").
 */
export function matchesVehicleQuery(vehicle: Vehicles, rawQuery: string): boolean {
  const trimmed = rawQuery.trim();
  if (trimmed.length < 2) return true;
  const tokens = normalizeSearchTokens(trimmed);
  if (!tokens.length) return true;

  const parts = [
    String(vehicle.Year),
    vehicle.Make,
    vehicle.Model,
    ...vehicle.Trim.map((tr) => tr.TrimName),
  ];
  return tokensMatchHaystack(tokens, buildHaystack(parts));
}

/**
 * Resolves the best (newest model year) matching vehicle for a Popular pill or
 * direct query, prioritizing matches on Year + Make + Model before falling back
 * to trim-level matches.
 */
export function findBestVehicleMatch(catalog: Vehicles[], term: string): Vehicles | null {
  const tokens = normalizeSearchTokens(term);
  if (!tokens.length) return null;

  const coreMatches = catalog.filter((v) =>
    tokensMatchHaystack(tokens, buildHaystack([String(v.Year), v.Make, v.Model]))
  );
  const pool = coreMatches.length ? coreMatches : catalog.filter((v) => matchesVehicleQuery(v, term));
  if (!pool.length) return null;

  const normalizedTarget = spacePunct(tokens.join(" "));
  return pool.slice().sort((a, b) => {
    if (b.Year !== a.Year) return b.Year - a.Year;
    const aExact = spacePunct(`${a.Make} ${a.Model}`) === normalizedTarget ? 1 : 0;
    const bExact = spacePunct(`${b.Make} ${b.Model}`) === normalizedTarget ? 1 : 0;
    if (bExact !== aExact) return bExact - aExact;
    return a.Model.length - b.Model.length;
  })[0];
}
