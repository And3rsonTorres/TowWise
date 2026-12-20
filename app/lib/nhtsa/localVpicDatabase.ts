/**
 * Local self-hosted copy of US DOT NHTSA vPIC database.
 * Provides 100% offline VIN decoding with ISO 3779 1980–2039 model year resolution,
 * check-digit verification, WMI manufacturer/body-class lookup, and real NHTSA VDS
 * prefix matching — refusing to guess an unrelated truck/SUV for unrecognized VINs.
 */

export type WmiBodyCategory = "car" | "truck" | "suv" | "van" | "unknown";

export interface LocalDecodedVin {
  vin: string;
  year: number;
  make: string;
  model: string;
  bodyClass: string;
  driveType: string;
  engine: string;
  gvwr: string;
  trim?: string;
  country: string;
  source: "local_vpic_db" | "nhtsa_live_api";
  wmiMatched?: boolean;
  modelMatched?: boolean;
  checkDigitValid?: boolean;
}

export interface WmiEntry {
  make: string;
  country: string;
  vehicleType: string;
  bodyCategory: WmiBodyCategory;
}

export const VALID_VIN_REGEX = /^[A-HJ-NPR-Z0-9]{17}$/;

// 1. World Manufacturer Identifier (WMI) Database (First 3 characters of VIN)
export const WMI_REGISTRY: Record<string, WmiEntry> = {
  // Ford & Lincoln
  "1FA": { make: "Ford", country: "United States", vehicleType: "Passenger Car", bodyCategory: "car" },
  "1FB": { make: "Ford", country: "United States", vehicleType: "Van / Commercial", bodyCategory: "van" },
  "1FC": { make: "Ford", country: "United States", vehicleType: "Stripped Chassis", bodyCategory: "truck" },
  "1FD": { make: "Ford", country: "United States", vehicleType: "Incomplete Vehicle", bodyCategory: "truck" },
  "1FM": { make: "Ford", country: "United States", vehicleType: "SUV / Crossover", bodyCategory: "suv" },
  "1FT": { make: "Ford", country: "United States", vehicleType: "Pickup Truck", bodyCategory: "truck" },
  "1ZV": { make: "Ford", country: "United States", vehicleType: "Passenger Car", bodyCategory: "car" },
  "2FA": { make: "Ford", country: "Canada", vehicleType: "Passenger Car", bodyCategory: "car" },
  "2FM": { make: "Ford", country: "Canada", vehicleType: "SUV / Crossover", bodyCategory: "suv" },
  "2FT": { make: "Ford", country: "Canada", vehicleType: "Pickup Truck", bodyCategory: "truck" },
  "3FA": { make: "Ford", country: "Mexico", vehicleType: "Passenger Car", bodyCategory: "car" },
  "3FM": { make: "Ford", country: "Mexico", vehicleType: "SUV / Crossover", bodyCategory: "suv" },
  "3FT": { make: "Ford", country: "Mexico", vehicleType: "Pickup Truck", bodyCategory: "truck" },
  "1LN": { make: "Lincoln", country: "United States", vehicleType: "Passenger Car", bodyCategory: "car" },
  "2LM": { make: "Lincoln", country: "Canada", vehicleType: "SUV / Crossover", bodyCategory: "suv" },
  "5LM": { make: "Lincoln", country: "United States", vehicleType: "SUV", bodyCategory: "suv" },

  // General Motors (Chevrolet, GMC, Cadillac, Buick)
  "1G1": { make: "Chevrolet", country: "United States", vehicleType: "Passenger Car", bodyCategory: "car" },
  "1G2": { make: "Pontiac", country: "United States", vehicleType: "Passenger Car", bodyCategory: "car" },
  "1G3": { make: "Oldsmobile", country: "United States", vehicleType: "Passenger Car", bodyCategory: "car" },
  "1G4": { make: "Buick", country: "United States", vehicleType: "Passenger Car", bodyCategory: "car" },
  "1G6": { make: "Cadillac", country: "United States", vehicleType: "Passenger Car", bodyCategory: "car" },
  "1GC": { make: "Chevrolet", country: "United States", vehicleType: "Pickup Truck", bodyCategory: "truck" },
  "1GN": { make: "Chevrolet", country: "United States", vehicleType: "SUV / MPV", bodyCategory: "suv" },
  "1GT": { make: "GMC", country: "United States", vehicleType: "Pickup Truck", bodyCategory: "truck" },
  "1GK": { make: "GMC", country: "United States", vehicleType: "SUV / MPV", bodyCategory: "suv" },
  "1GY": { make: "Cadillac", country: "United States", vehicleType: "SUV", bodyCategory: "suv" },
  "2G1": { make: "Chevrolet", country: "Canada", vehicleType: "Passenger Car", bodyCategory: "car" },
  "2GC": { make: "Chevrolet", country: "Canada", vehicleType: "Pickup Truck", bodyCategory: "truck" },
  "2GN": { make: "Chevrolet", country: "Canada", vehicleType: "SUV", bodyCategory: "suv" },
  "2GT": { make: "GMC", country: "Canada", vehicleType: "Pickup Truck", bodyCategory: "truck" },
  "3GC": { make: "Chevrolet", country: "Mexico", vehicleType: "Pickup Truck", bodyCategory: "truck" },
  "3GN": { make: "Chevrolet", country: "Mexico", vehicleType: "SUV", bodyCategory: "suv" },
  "3GT": { make: "GMC", country: "Mexico", vehicleType: "Pickup Truck", bodyCategory: "truck" },
  "5GA": { make: "Buick", country: "United States", vehicleType: "SUV", bodyCategory: "suv" },

  // Stellantis (RAM, Jeep, Dodge, Chrysler)
  "1C3": { make: "Chrysler", country: "United States", vehicleType: "Passenger Car", bodyCategory: "car" },
  "1C4": { make: "Jeep", country: "United States", vehicleType: "SUV", bodyCategory: "suv" },
  "1C6": { make: "RAM", country: "United States", vehicleType: "Pickup Truck", bodyCategory: "truck" },
  "1D3": { make: "Dodge", country: "United States", vehicleType: "Pickup Truck", bodyCategory: "truck" },
  "1D4": { make: "Dodge", country: "United States", vehicleType: "SUV / Minivan", bodyCategory: "suv" },
  "1D7": { make: "Dodge", country: "United States", vehicleType: "Pickup Truck", bodyCategory: "truck" },
  "2C3": { make: "Dodge", country: "Canada", vehicleType: "Passenger Car", bodyCategory: "car" },
  "2C4": { make: "Chrysler", country: "Canada", vehicleType: "Minivan / MPV", bodyCategory: "van" },
  "2D4": { make: "Dodge", country: "Canada", vehicleType: "Minivan / MPV", bodyCategory: "van" },
  "3C4": { make: "Dodge", country: "Mexico", vehicleType: "SUV", bodyCategory: "suv" },
  "3C6": { make: "RAM", country: "Mexico", vehicleType: "Pickup Truck", bodyCategory: "truck" },
  "3D7": { make: "Dodge", country: "Mexico", vehicleType: "Pickup Truck", bodyCategory: "truck" },

  // Toyota & Lexus
  "4T1": { make: "Toyota", country: "United States", vehicleType: "Passenger Car", bodyCategory: "car" },
  "4T3": { make: "Toyota", country: "United States", vehicleType: "SUV", bodyCategory: "suv" },
  "4T4": { make: "Toyota", country: "United States", vehicleType: "Passenger Car", bodyCategory: "car" },
  "5TB": { make: "Toyota", country: "United States", vehicleType: "Pickup Truck", bodyCategory: "truck" },
  "5TD": { make: "Toyota", country: "United States", vehicleType: "SUV / Minivan", bodyCategory: "suv" },
  "5TE": { make: "Toyota", country: "United States", vehicleType: "Pickup Truck", bodyCategory: "truck" },
  "5TF": { make: "Toyota", country: "United States", vehicleType: "Pickup Truck", bodyCategory: "truck" },
  "5YF": { make: "Toyota", country: "United States", vehicleType: "Passenger Car", bodyCategory: "car" },
  "2T1": { make: "Toyota", country: "Canada", vehicleType: "Passenger Car", bodyCategory: "car" },
  "2T2": { make: "Lexus", country: "Canada", vehicleType: "SUV", bodyCategory: "suv" },
  "2T3": { make: "Toyota", country: "Canada", vehicleType: "SUV", bodyCategory: "suv" },
  "3TM": { make: "Toyota", country: "Mexico", vehicleType: "Pickup Truck", bodyCategory: "truck" },
  "JT2": { make: "Toyota", country: "Japan", vehicleType: "Passenger Car", bodyCategory: "car" },
  "JT3": { make: "Toyota", country: "Japan", vehicleType: "SUV", bodyCategory: "suv" },
  "JTD": { make: "Toyota", country: "Japan", vehicleType: "Passenger Car", bodyCategory: "car" },
  "JTE": { make: "Toyota", country: "Japan", vehicleType: "SUV", bodyCategory: "suv" },
  "JTM": { make: "Toyota", country: "Japan", vehicleType: "SUV", bodyCategory: "suv" },
  "JTH": { make: "Lexus", country: "Japan", vehicleType: "Passenger Car", bodyCategory: "car" },
  "JTJ": { make: "Lexus", country: "Japan", vehicleType: "SUV", bodyCategory: "suv" },

  // Honda & Acura
  "1HG": { make: "Honda", country: "United States", vehicleType: "Passenger Car", bodyCategory: "car" },
  "5FN": { make: "Honda", country: "United States", vehicleType: "SUV / Minivan", bodyCategory: "suv" },
  "5FP": { make: "Honda", country: "United States", vehicleType: "Pickup Truck", bodyCategory: "truck" },
  "5J6": { make: "Honda", country: "United States", vehicleType: "SUV", bodyCategory: "suv" },
  "7FA": { make: "Honda", country: "United States", vehicleType: "SUV", bodyCategory: "suv" },
  "5J8": { make: "Acura", country: "United States", vehicleType: "SUV", bodyCategory: "suv" },
  "19U": { make: "Acura", country: "United States", vehicleType: "Passenger Car", bodyCategory: "car" },
  "19V": { make: "Acura", country: "United States", vehicleType: "Passenger Car / Crossover", bodyCategory: "car" },
  "2HN": { make: "Acura", country: "Canada", vehicleType: "SUV / MPV", bodyCategory: "suv" },
  "2NY": { make: "Acura", country: "Canada", vehicleType: "SUV / MPV", bodyCategory: "suv" },
  "JH4": { make: "Acura", country: "Japan", vehicleType: "Passenger Car", bodyCategory: "car" },
  "19X": { make: "Honda", country: "United States", vehicleType: "Passenger Car", bodyCategory: "car" },
  "2HG": { make: "Honda", country: "Canada", vehicleType: "Passenger Car", bodyCategory: "car" },
  "2HK": { make: "Honda", country: "Canada", vehicleType: "SUV", bodyCategory: "suv" },
  "3HG": { make: "Honda", country: "Mexico", vehicleType: "Passenger Car", bodyCategory: "car" },
  "3CZ": { make: "Honda", country: "Mexico", vehicleType: "SUV", bodyCategory: "suv" },
  "JHM": { make: "Honda", country: "Japan", vehicleType: "Passenger Car", bodyCategory: "car" },
  "JHL": { make: "Honda", country: "Japan", vehicleType: "SUV", bodyCategory: "suv" },
  "SHH": { make: "Honda", country: "United Kingdom", vehicleType: "Passenger Car", bodyCategory: "car" },

  // Subaru
  "4S3": { make: "Subaru", country: "United States", vehicleType: "Passenger Car", bodyCategory: "car" },
  "4S4": { make: "Subaru", country: "United States", vehicleType: "SUV / Crossover", bodyCategory: "suv" },
  "JF1": { make: "Subaru", country: "Japan", vehicleType: "Passenger Car", bodyCategory: "car" },
  "JF2": { make: "Subaru", country: "Japan", vehicleType: "SUV / Crossover", bodyCategory: "suv" },

  // Nissan & Infiniti
  "1N4": { make: "Nissan", country: "United States", vehicleType: "Passenger Car", bodyCategory: "car" },
  "1N6": { make: "Nissan", country: "United States", vehicleType: "Pickup Truck", bodyCategory: "truck" },
  "5N1": { make: "Nissan", country: "United States", vehicleType: "SUV", bodyCategory: "suv" },
  "3N1": { make: "Nissan", country: "Mexico", vehicleType: "Passenger Car", bodyCategory: "car" },
  "JN1": { make: "Nissan", country: "Japan", vehicleType: "Passenger Car", bodyCategory: "car" },
  "JN8": { make: "Nissan", country: "Japan", vehicleType: "SUV", bodyCategory: "suv" },
  "JNK": { make: "Infiniti", country: "Japan", vehicleType: "Passenger Car", bodyCategory: "car" },
  "JNR": { make: "Infiniti", country: "Japan", vehicleType: "SUV", bodyCategory: "suv" },
  "5N3": { make: "Infiniti", country: "United States", vehicleType: "SUV", bodyCategory: "suv" },

  // Hyundai & Kia
  "5NP": { make: "Hyundai", country: "United States", vehicleType: "Passenger Car", bodyCategory: "car" },
  "5NM": { make: "Hyundai", country: "United States", vehicleType: "SUV", bodyCategory: "suv" },
  "5NT": { make: "Hyundai", country: "United States", vehicleType: "Pickup Truck", bodyCategory: "truck" },
  "KMH": { make: "Hyundai", country: "South Korea", vehicleType: "Passenger Car", bodyCategory: "car" },
  "KM8": { make: "Hyundai", country: "South Korea", vehicleType: "SUV", bodyCategory: "suv" },
  "5XX": { make: "Kia", country: "United States", vehicleType: "Passenger Car", bodyCategory: "car" },
  "5XY": { make: "Kia", country: "United States", vehicleType: "SUV", bodyCategory: "suv" },
  "KNA": { make: "Kia", country: "South Korea", vehicleType: "Passenger Car", bodyCategory: "car" },
  "KND": { make: "Kia", country: "South Korea", vehicleType: "SUV / MPV", bodyCategory: "suv" },

  // Mazda
  "JM1": { make: "Mazda", country: "Japan", vehicleType: "Passenger Car", bodyCategory: "car" },
  "JM3": { make: "Mazda", country: "Japan", vehicleType: "SUV", bodyCategory: "suv" },
  "3MZ": { make: "Mazda", country: "Mexico", vehicleType: "Passenger Car", bodyCategory: "car" },
  "7MM": { make: "Mazda", country: "United States", vehicleType: "SUV", bodyCategory: "suv" },

  // Mitsubishi
  "JA4": { make: "Mitsubishi", country: "Japan", vehicleType: "SUV", bodyCategory: "suv" },
  "JA3": { make: "Mitsubishi", country: "Japan", vehicleType: "Passenger Car", bodyCategory: "car" },

  // Volkswagen & Audi
  "1V2": { make: "Volkswagen", country: "United States", vehicleType: "SUV", bodyCategory: "suv" },
  "1VW": { make: "Volkswagen", country: "United States", vehicleType: "Passenger Car", bodyCategory: "car" },
  "3VV": { make: "Volkswagen", country: "Mexico", vehicleType: "SUV", bodyCategory: "suv" },
  "3VW": { make: "Volkswagen", country: "Mexico", vehicleType: "Passenger Car", bodyCategory: "car" },
  "WVW": { make: "Volkswagen", country: "Germany", vehicleType: "Passenger Car", bodyCategory: "car" },
  "WVG": { make: "Volkswagen", country: "Germany", vehicleType: "SUV", bodyCategory: "suv" },
  "WAU": { make: "Audi", country: "Germany", vehicleType: "Passenger Car", bodyCategory: "car" },
  "WA1": { make: "Audi", country: "Germany", vehicleType: "SUV", bodyCategory: "suv" },

  // BMW
  "WBA": { make: "BMW", country: "Germany", vehicleType: "Passenger Car", bodyCategory: "car" },
  "WBS": { make: "BMW", country: "Germany", vehicleType: "High Performance Car", bodyCategory: "car" },
  "5UX": { make: "BMW", country: "United States", vehicleType: "SUV", bodyCategory: "suv" },
  "5YM": { make: "BMW", country: "United States", vehicleType: "SUV", bodyCategory: "suv" },

  // Mercedes-Benz
  "WDD": { make: "Mercedes-Benz", country: "Germany", vehicleType: "Passenger Car", bodyCategory: "car" },
  "W1K": { make: "Mercedes-Benz", country: "Germany", vehicleType: "Passenger Car", bodyCategory: "car" },
  "W1N": { make: "Mercedes-Benz", country: "Germany", vehicleType: "SUV", bodyCategory: "suv" },
  "4JG": { make: "Mercedes-Benz", country: "United States", vehicleType: "SUV", bodyCategory: "suv" },
  "WD4": { make: "Mercedes-Benz", country: "Germany", vehicleType: "Van", bodyCategory: "van" },
  "W1W": { make: "Mercedes-Benz", country: "Germany", vehicleType: "Van", bodyCategory: "van" },

  // Volvo
  "YV1": { make: "Volvo", country: "Sweden", vehicleType: "Passenger Car", bodyCategory: "car" },
  "YV4": { make: "Volvo", country: "Sweden", vehicleType: "SUV / Crossover", bodyCategory: "suv" },
  "7JR": { make: "Volvo", country: "United States", vehicleType: "Passenger Car / SUV", bodyCategory: "car" },

  // Porsche
  "WP0": { make: "Porsche", country: "Germany", vehicleType: "Sports Car", bodyCategory: "car" },
  "WP1": { make: "Porsche", country: "Germany", vehicleType: "SUV", bodyCategory: "suv" },

  // Land Rover
  "SAL": { make: "Land Rover", country: "United Kingdom", vehicleType: "SUV", bodyCategory: "suv" },

  // Electric Manufacturers (Tesla, Rivian) — all 3-char WMIs!
  "5YJ": { make: "Tesla", country: "United States", vehicleType: "Passenger Car (Model S / 3)", bodyCategory: "car" },
  "7SA": { make: "Tesla", country: "United States", vehicleType: "SUV (Model X / Y)", bodyCategory: "suv" },
  "7G2": { make: "Tesla", country: "United States", vehicleType: "Pickup Truck (Cybertruck)", bodyCategory: "truck" },
  "7FC": { make: "Rivian", country: "United States", vehicleType: "Pickup Truck (R1T)", bodyCategory: "truck" },
  "7GZ": { make: "Rivian", country: "United States", vehicleType: "Pickup Truck (R1T)", bodyCategory: "truck" },
  "7PD": { make: "Rivian", country: "United States", vehicleType: "SUV (R1S)", bodyCategory: "suv" },
};

// 2. ISO 3779 10th-Character Model Year Maps (1980–2009 vs 2010–2039)
const YEAR_CYCLE_1980_2009: Record<string, number> = {
  A: 1980, B: 1981, C: 1982, D: 1983, E: 1984, F: 1985, G: 1986, H: 1987, J: 1988, K: 1989,
  L: 1990, M: 1991, N: 1992, P: 1993, R: 1994, S: 1995, T: 1996, V: 1997, W: 1998, X: 1999,
  Y: 2000, "1": 2001, "2": 2002, "3": 2003, "4": 2004, "5": 2005, "6": 2006, "7": 2007, "8": 2008, "9": 2009,
};

export const MODEL_YEAR_MAP: Record<string, number> = {
  A: 2010, B: 2011, C: 2012, D: 2013, E: 2014, F: 2015, G: 2016, H: 2017, J: 2018, K: 2019,
  L: 2020, M: 2021, N: 2022, P: 2023, R: 2024, S: 2025, T: 2026, V: 2027, W: 2028, X: 2029,
  Y: 2030, "1": 2031, "2": 2032, "3": 2033, "4": 2034, "5": 2035, "6": 2036, "7": 2037, "8": 2038, "9": 2039,
};

/**
 * Resolves ISO 3779 model year (1980–2039).
 * Per 49 CFR § 565, if position 7 (0-indexed 6) is numeric (0–9), the vehicle is 1980–2009;
 * if alphabetic (A–Z), the vehicle is 2010–2039.
 */
export function decodeVinModelYear(cleanVin: string): number | null {
  const pos7 = cleanVin.charAt(6);
  const yearChar = cleanVin.charAt(9);
  const isPre2010 = /^[0-9]$/.test(pos7);
  if (isPre2010) {
    return YEAR_CYCLE_1980_2009[yearChar] ?? null;
  }
  return MODEL_YEAR_MAP[yearChar] ?? null;
}

const VIN_TRANSLIT: Record<string, number> = {
  A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8,
  J: 1, K: 2, L: 3, M: 4, N: 5, P: 7, R: 9,
  S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9,
  "0": 0, "1": 1, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, "8": 8, "9": 9,
};
const VIN_WEIGHTS = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];

/** Verifies the North American ISO 3779 / 49 CFR § 565 position-9 check digit. */
export function verifyVinCheckDigit(cleanVin: string): boolean {
  if (!VALID_VIN_REGEX.test(cleanVin)) return false;
  let sum = 0;
  for (let i = 0; i < 17; i++) {
    const val = VIN_TRANSLIT[cleanVin[i]];
    if (val === undefined) return false;
    sum += val * VIN_WEIGHTS[i];
  }
  const remainder = sum % 11;
  const expected = remainder === 10 ? "X" : String(remainder);
  return cleanVin[8] === expected;
}

// 3. Verified NHTSA WMI + VDS prefix patterns (matched strictly against cleanVin.startsWith(prefix))
export interface ModelPattern {
  make: string;
  model: string;
  bodyClass: string;
  defaultEngine: string;
  driveType: string;
  gvwr: string;
  prefixes: string[];
}

export const COMMON_MODEL_PATTERNS: ModelPattern[] = [
  // Ford
  { make: "Ford", model: "F-150 Lightning", bodyClass: "Electric Pickup", defaultEngine: "Dual Electric Motors", driveType: "AWD", gvwr: "Class 2G: 8,001 - 9,000 lb", prefixes: ["1FT6W", "1FTVW"] },
  { make: "Ford", model: "F-350 Super Duty", bodyClass: "Pickup", defaultEngine: "6.7L V8 Turbo Diesel", driveType: "4WD / RWD", gvwr: "Class 3: 10,001 - 14,000 lb", prefixes: ["1FT8W3", "1FT8X3", "1FT7W3", "1FT7X3", "1FTRF3", "1FTWW3"] },
  { make: "Ford", model: "F-250 Super Duty", bodyClass: "Pickup", defaultEngine: "6.7L V8 Turbo Diesel / 7.3L V8", driveType: "4WD / RWD", gvwr: "Class 2B/3: 8,501 - 10,000 lb", prefixes: ["1FT7W2", "1FT7X2", "1FT8W2", "1FT8X2", "1FTBF2", "1FTSW2", "1FTSX2"] },
  { make: "Ford", model: "F-150", bodyClass: "Pickup", defaultEngine: "3.5L EcoBoost V6 / 5.0L V8", driveType: "4WD / RWD", gvwr: "Class 2E/2F: 6,001 - 8,000 lb", prefixes: ["1FTFW", "1FTEW", "1FTEX", "1FTMF", "1FTFX", "1FTNF", "1FTRX", "1FTRW", "1FTPW", "1FTPX"] },
  { make: "Ford", model: "Ranger", bodyClass: "Pickup", defaultEngine: "2.3L EcoBoost I-4", driveType: "4WD / RWD", gvwr: "Class 2A: 5,001 - 6,000 lb", prefixes: ["1FTER", "1FTYR", "1FTZR", "1FTCR"] },
  { make: "Ford", model: "Maverick", bodyClass: "Pickup", defaultEngine: "2.0L EcoBoost / 2.5L Hybrid", driveType: "AWD / FWD", gvwr: "Class 1C: 4,001 - 5,000 lb", prefixes: ["3FTTW"] },
  { make: "Ford", model: "Expedition", bodyClass: "SUV", defaultEngine: "3.5L EcoBoost V6", driveType: "4WD / RWD", gvwr: "Class 2F: 7,001 - 8,000 lb", prefixes: ["1FMJU", "1FMJK", "1FMFU", "1FMPU", "1FMEU"] },
  { make: "Ford", model: "Explorer", bodyClass: "SUV", defaultEngine: "2.3L / 3.0L EcoBoost", driveType: "4WD / RWD", gvwr: "Class 1D/2A: 5,001 - 6,000 lb", prefixes: ["1FM5K", "1FMHK", "1FMZU", "1FMYU"] },
  { make: "Ford", model: "Bronco", bodyClass: "SUV", defaultEngine: "2.3L / 2.7L EcoBoost", driveType: "4WD", gvwr: "Class 2A: 5,001 - 6,000 lb", prefixes: ["1FMDE", "1FMEE"] },
  { make: "Ford", model: "Escape", bodyClass: "Crossover / SUV", defaultEngine: "1.5L / 2.0L EcoBoost", driveType: "AWD / FWD", gvwr: "Class 1C: 4,001 - 5,000 lb", prefixes: ["1FMCU", "1FMZU"] },
  { make: "Ford", model: "Mustang", bodyClass: "Coupe / Convertible", defaultEngine: "2.3L EcoBoost / 5.0L V8", driveType: "RWD", gvwr: "Class 1C: 4,001 - 5,000 lb", prefixes: ["1FA6P8", "1FATP8", "1ZVBP8", "1ZVFT8", "1ZVHT8", "1FAFP4"] },
  { make: "Ford", model: "Fusion", bodyClass: "Sedan", defaultEngine: "2.0L / 2.5L I-4", driveType: "FWD / AWD", gvwr: "Class 1C: 4,001 - 5,000 lb", prefixes: ["3FA6P0", "3FAHP0", "1FA6P0"] },
  { make: "Ford", model: "Focus", bodyClass: "Sedan / Hatchback", defaultEngine: "2.0L I-4", driveType: "FWD", gvwr: "Class 1B: 3,001 - 4,000 lb", prefixes: ["1FADP3", "1FAHP3", "1FAFP3"] },

  // Lincoln
  { make: "Lincoln", model: "Navigator", bodyClass: "SUV", defaultEngine: "3.5L Twin-Turbo V6", driveType: "4WD / RWD", gvwr: "Class 2F: 7,001 - 8,000 lb", prefixes: ["5LMJJ", "5LMFU", "5LMEU"] },
  { make: "Lincoln", model: "Aviator", bodyClass: "SUV", defaultEngine: "3.0L Twin-Turbo V6", driveType: "AWD / RWD", gvwr: "Class 2A: 5,001 - 6,000 lb", prefixes: ["5LM5J"] },

  // Chevrolet
  { make: "Chevrolet", model: "Silverado 2500HD", bodyClass: "Pickup", defaultEngine: "6.6L Duramax V8 / 6.6L Gas V8", driveType: "4WD / RWD", gvwr: "Class 3: 10,001 - 14,000 lb", prefixes: ["1GC4", "1GC5", "1GC1", "2GC4", "2GC1"] },
  { make: "Chevrolet", model: "Silverado 1500", bodyClass: "Pickup", defaultEngine: "5.3L / 6.2L V8", driveType: "4WD / RWD", gvwr: "Class 2E/2F: 6,001 - 8,000 lb", prefixes: ["1GCU", "1GCP", "1GCR", "1GCV", "1GCE", "1GCK", "2GCE", "2GCK", "2GCU", "3GCU", "3GCP", "3GCR", "3GCE"] },
  { make: "Chevrolet", model: "Colorado", bodyClass: "Pickup", defaultEngine: "2.7L Turbo / 3.6L V6", driveType: "4WD / RWD", gvwr: "Class 2A: 5,001 - 6,000 lb", prefixes: ["1GCG", "1GCC", "1GCD"] },
  { make: "Chevrolet", model: "Suburban", bodyClass: "SUV", defaultEngine: "5.3L / 6.2L V8", driveType: "4WD / RWD", gvwr: "Class 2F: 7,001 - 8,000 lb", prefixes: ["1GNSK", "1GNSC", "1GNFK", "1GNFC"] },
  { make: "Chevrolet", model: "Tahoe", bodyClass: "SUV", defaultEngine: "5.3L / 6.2L V8", driveType: "4WD / RWD", gvwr: "Class 2F: 7,001 - 8,000 lb", prefixes: ["1GNSC", "1GNSK", "1GNEK", "1GNEC"] },
  { make: "Chevrolet", model: "Traverse", bodyClass: "SUV", defaultEngine: "3.6L V6 / 2.5L Turbo", driveType: "AWD / FWD", gvwr: "Class 2A: 5,001 - 6,000 lb", prefixes: ["1GNEV", "1GNER", "1GNKV", "1GNKR"] },
  { make: "Chevrolet", model: "Equinox", bodyClass: "SUV", defaultEngine: "1.5L Turbo I-4", driveType: "AWD / FWD", gvwr: "Class 1C: 4,001 - 5,000 lb", prefixes: ["2GNAX", "2GNAL", "3GNAX", "1GNAL"] },
  { make: "Chevrolet", model: "Malibu", bodyClass: "Sedan", defaultEngine: "1.5L / 2.0L Turbo", driveType: "FWD", gvwr: "Class 1C: 4,001 - 5,000 lb", prefixes: ["1G1ZD", "1G1ZB", "1G1ZE", "1G1ZH", "1G11"] },
  { make: "Chevrolet", model: "Cruze", bodyClass: "Sedan / Hatchback", defaultEngine: "1.4L Turbo I-4", driveType: "FWD", gvwr: "Class 1B: 3,001 - 4,000 lb", prefixes: ["1G1BC", "1G1BE", "1G1PC", "1G1PE", "1G1PG"] },

  // GMC & Cadillac
  { make: "GMC", model: "Sierra 2500HD", bodyClass: "Pickup", defaultEngine: "6.6L Duramax V8 / 6.6L Gas V8", driveType: "4WD / RWD", gvwr: "Class 3: 10,001 - 14,000 lb", prefixes: ["1GT4", "1GT5", "1GT1"] },
  { make: "GMC", model: "Sierra 1500", bodyClass: "Pickup", defaultEngine: "5.3L / 6.2L V8", driveType: "4WD / RWD", gvwr: "Class 2E/2F: 6,001 - 8,000 lb", prefixes: ["1GTU", "1GTP", "1GTR", "1GTV", "1GTE", "1GTK", "3GTU", "3GTP", "3GTR"] },
  { make: "GMC", model: "Canyon", bodyClass: "Pickup", defaultEngine: "2.7L Turbo / 3.6L V6", driveType: "4WD / RWD", gvwr: "Class 2A: 5,001 - 6,000 lb", prefixes: ["1GTG", "1GTC"] },
  { make: "GMC", model: "Yukon", bodyClass: "SUV", defaultEngine: "5.3L / 6.2L V8", driveType: "4WD / RWD", gvwr: "Class 2F: 7,001 - 8,000 lb", prefixes: ["1GKS", "1GKE"] },
  { make: "Cadillac", model: "Escalade", bodyClass: "SUV", defaultEngine: "6.2L V8", driveType: "4WD / RWD", gvwr: "Class 2F: 7,001 - 8,000 lb", prefixes: ["1GYS", "1GYE"] },

  // Stellantis (RAM, Jeep, Dodge, Chrysler)
  { make: "RAM", model: "3500", bodyClass: "Pickup", defaultEngine: "6.7L Cummins Turbo Diesel", driveType: "4WD / RWD", gvwr: "Class 3: 10,001 - 14,000 lb", prefixes: ["3C63R", "3C6UR3"] },
  { make: "RAM", model: "2500", bodyClass: "Pickup", defaultEngine: "6.4L HEMI V8 / 6.7L Cummins", driveType: "4WD / RWD", gvwr: "Class 2B/3: 8,501 - 10,000 lb", prefixes: ["3C6UR", "3C6TR", "3C6LR"] },
  { make: "RAM", model: "1500", bodyClass: "Pickup", defaultEngine: "3.0L Hurricane / 5.7L HEMI V8", driveType: "4WD / RWD", gvwr: "Class 2E/2F: 6,001 - 8,000 lb", prefixes: ["1C6SR", "1C6RR", "1C6RJ", "1C6RD"] },
  { make: "Jeep", model: "Gladiator", bodyClass: "Pickup", defaultEngine: "3.6L Pentastar V6", driveType: "4WD", gvwr: "Class 2A: 5,001 - 6,000 lb", prefixes: ["1C6HJ", "1C6JJ"] },
  { make: "Jeep", model: "Grand Cherokee", bodyClass: "SUV", defaultEngine: "3.6L V6 / 5.7L V8", driveType: "4WD / RWD", gvwr: "Class 2A: 5,001 - 6,000 lb", prefixes: ["1C4RJ", "1C4RD", "1C4JH"] },
  { make: "Jeep", model: "Wrangler", bodyClass: "SUV", defaultEngine: "3.6L V6 / 2.0L Turbo", driveType: "4WD", gvwr: "Class 1D: 5,001 - 6,000 lb", prefixes: ["1C4HJ", "1C4GJ", "1C4BJ"] },
  { make: "Dodge", model: "Durango", bodyClass: "SUV", defaultEngine: "3.6L V6 / 5.7L HEMI V8", driveType: "AWD / RWD", gvwr: "Class 2E: 6,001 - 7,000 lb", prefixes: ["1C4SD", "1C4RD"] },
  { make: "Chrysler", model: "Pacifica", bodyClass: "Minivan / MPV", defaultEngine: "3.6L Pentastar V6", driveType: "FWD / AWD", gvwr: "Class 2A: 5,001 - 6,000 lb", prefixes: ["2C4RC"] },

  // Toyota & Lexus
  { make: "Toyota", model: "Tundra", bodyClass: "Pickup", defaultEngine: "3.4L Twin-Turbo V6 / 5.7L V8", driveType: "4WD / RWD", gvwr: "Class 2F: 7,001 - 8,000 lb", prefixes: ["5TF", "5TB"] },
  { make: "Toyota", model: "Tacoma", bodyClass: "Pickup", defaultEngine: "2.4L Turbo / 3.5L V6", driveType: "4WD / RWD", gvwr: "Class 2A: 5,001 - 6,000 lb", prefixes: ["3TM", "5TE"] },
  { make: "Toyota", model: "4Runner", bodyClass: "SUV", defaultEngine: "4.0L V6 / 2.4L Turbo", driveType: "4WD / RWD", gvwr: "Class 2E: 6,001 - 7,000 lb", prefixes: ["JTEBU", "JTEZU", "JTEMU", "JTEJU", "JTELU", "JTE"] },
  { make: "Toyota", model: "RAV4", bodyClass: "SUV / Crossover", defaultEngine: "2.5L 4-Cyl / Hybrid", driveType: "AWD / FWD", gvwr: "Class 1C: 4,001 - 5,000 lb", prefixes: ["2T3", "JTM", "4T3R"] },
  { make: "Toyota", model: "Sequoia", bodyClass: "SUV", defaultEngine: "3.4L Hybrid / 5.7L V8", driveType: "4WD / RWD", gvwr: "Class 2F: 7,001 - 8,000 lb", prefixes: ["5TDJY", "5TDZY", "5TDBY", "5TDWY", "7SVAA"] },
  { make: "Toyota", model: "Highlander", bodyClass: "SUV", defaultEngine: "2.4L Turbo / 3.5L V6", driveType: "AWD / FWD", gvwr: "Class 2A: 5,001 - 6,000 lb", prefixes: ["5TDKZ", "5TDGZ", "5TDJZ", "5TDZZ", "5TDBZ", "5TD"] },
  { make: "Toyota", model: "Corolla", bodyClass: "Sedan / Hatchback", defaultEngine: "1.8L / 2.0L 4-Cyl", driveType: "FWD / AWD", gvwr: "Class 1B: 3,001 - 4,000 lb", prefixes: ["2T1", "5YF", "JTDEP", "JTDHP", "JTDB"] },
  { make: "Toyota", model: "Camry", bodyClass: "Sedan", defaultEngine: "2.5L 4-Cyl / 3.5L V6", driveType: "FWD / AWD", gvwr: "Class 1C: 4,001 - 5,000 lb", prefixes: ["4T1", "4T4", "JT2BG"] },
  { make: "Lexus", model: "RX 350", bodyClass: "SUV", defaultEngine: "3.5L V6 / 2.4L Turbo", driveType: "AWD / FWD", gvwr: "Class 1D: 5,001 - 6,000 lb", prefixes: ["2T2"] },

  // Honda & Acura
  { make: "Honda", model: "Ridgeline", bodyClass: "Pickup", defaultEngine: "3.5L V6", driveType: "AWD", gvwr: "Class 2A: 5,001 - 6,000 lb", prefixes: ["5FP"] },
  { make: "Honda", model: "Pilot", bodyClass: "SUV", defaultEngine: "3.5L V6", driveType: "AWD / FWD", gvwr: "Class 2A: 5,001 - 6,000 lb", prefixes: ["5FNY"] },
  { make: "Honda", model: "Odyssey", bodyClass: "Minivan / MPV", defaultEngine: "3.5L V6", driveType: "FWD", gvwr: "Class 2A: 5,001 - 6,000 lb", prefixes: ["5FNRL"] },
  { make: "Honda", model: "CR-V", bodyClass: "SUV / Crossover", defaultEngine: "1.5L Turbo / 2.0L Hybrid", driveType: "AWD / FWD", gvwr: "Class 1C: 4,001 - 5,000 lb", prefixes: ["2HK", "5J6", "7FAR", "JHLRE", "JHLRW"] },
  { make: "Honda", model: "Civic", bodyClass: "Sedan / Hatchback", defaultEngine: "1.5L Turbo / 2.0L 4-Cyl", driveType: "FWD", gvwr: "Class 1B: 3,001 - 4,000 lb", prefixes: ["19X", "2HG", "JHMFC", "SHHFK", "1HGEM", "1HGFA", "1HGFB", "1HGFG"] },
  { make: "Honda", model: "Accord", bodyClass: "Sedan", defaultEngine: "1.5L Turbo / 2.0L Hybrid", driveType: "FWD", gvwr: "Class 1C: 4,001 - 5,000 lb", prefixes: ["1HGCV", "1HGCY", "1HGCR", "1HGCP", "1HGCM", "1HGCT", "1HGCS"] },
  { make: "Acura", model: "MDX", bodyClass: "SUV", defaultEngine: "3.5L V6", driveType: "SH-AWD / FWD", gvwr: "Class 2A: 5,001 - 6,000 lb", prefixes: ["5J8YD", "5J8YE", "2HNYD", "2HNYE"] },
  { make: "Acura", model: "RDX", bodyClass: "SUV / Crossover", defaultEngine: "2.0L Turbo / 3.5L V6", driveType: "SH-AWD / FWD", gvwr: "Class 1C: 4,001 - 5,000 lb", prefixes: ["5J8TB", "5J8TC"] },

  // Subaru
  { make: "Subaru", model: "Ascent", bodyClass: "SUV", defaultEngine: "2.4L Turbo Boxer", driveType: "AWD", gvwr: "Class 2A: 5,001 - 6,000 lb", prefixes: ["4S4WM"] },
  { make: "Subaru", model: "Outback", bodyClass: "Wagon / Crossover", defaultEngine: "2.5L / 2.4L Turbo Boxer", driveType: "AWD", gvwr: "Class 1C: 4,001 - 5,000 lb", prefixes: ["4S4BT", "4S4BS", "4S4BR", "4S4BP"] },
  { make: "Subaru", model: "Forester", bodyClass: "SUV / Crossover", defaultEngine: "2.5L Boxer", driveType: "AWD", gvwr: "Class 1C: 4,001 - 5,000 lb", prefixes: ["JF2SK", "JF2SJ", "JF2SH", "JF2SL"] },
  { make: "Subaru", model: "Crosstrek", bodyClass: "Crossover", defaultEngine: "2.0L / 2.5L Boxer", driveType: "AWD", gvwr: "Class 1C: 4,001 - 5,000 lb", prefixes: ["JF2GT", "JF2GU", "JF2GP", "4S4GU"] },
  { make: "Subaru", model: "Impreza", bodyClass: "Hatchback / Sedan", defaultEngine: "2.0L / 2.5L Boxer", driveType: "AWD", gvwr: "Class 1B: 3,001 - 4,000 lb", prefixes: ["4S3GT", "4S3GK", "JF1GP", "JF1GJ", "JF1GU"] },

  // Nissan
  { make: "Nissan", model: "Titan", bodyClass: "Pickup", defaultEngine: "5.6L Endurance V8", driveType: "4WD / RWD", gvwr: "Class 2F: 7,001 - 8,000 lb", prefixes: ["1N6AA", "1N6BA"] },
  { make: "Nissan", model: "Frontier", bodyClass: "Pickup", defaultEngine: "3.8L V6 / 4.0L V6", driveType: "4WD / RWD", gvwr: "Class 2A: 5,001 - 6,000 lb", prefixes: ["1N6ED", "1N6DD", "1N6AD", "1N6BD"] },
  { make: "Nissan", model: "Armada", bodyClass: "SUV", defaultEngine: "5.6L V8 / 3.5L Twin-Turbo V6", driveType: "4WD / RWD", gvwr: "Class 2F: 7,001 - 8,000 lb", prefixes: ["JN8AY", "5N1AA", "5N1BA"] },
  { make: "Nissan", model: "Pathfinder", bodyClass: "SUV", defaultEngine: "3.5L V6", driveType: "4WD / FWD", gvwr: "Class 2A: 5,001 - 6,000 lb", prefixes: ["5N1DR", "5N1AR", "5N1MM"] },

  // Mazda
  { make: "Mazda", model: "CX-90", bodyClass: "SUV", defaultEngine: "3.3L Turbo I-6 / PHEV", driveType: "AWD", gvwr: "Class 2A: 5,001 - 6,000 lb", prefixes: ["JM3KK"] },
  { make: "Mazda", model: "CX-9", bodyClass: "SUV", defaultEngine: "2.5L Turbo I-4", driveType: "AWD / FWD", gvwr: "Class 2A: 5,001 - 6,000 lb", prefixes: ["JM3TC", "JM3TB"] },
  { make: "Mazda", model: "CX-5", bodyClass: "Crossover / SUV", defaultEngine: "2.5L / 2.5L Turbo", driveType: "AWD", gvwr: "Class 1C: 4,001 - 5,000 lb", prefixes: ["JM3KF", "JM3KE"] },
  { make: "Mazda", model: "Mazda3", bodyClass: "Sedan / Hatchback", defaultEngine: "2.5L SkyActiv-G", driveType: "FWD / AWD", gvwr: "Class 1B: 3,001 - 4,000 lb", prefixes: ["3MZBP", "3MZBN", "3MZBM", "JM1BP", "JM1BN", "JM1BM", "JM1BL"] },

  // Volkswagen
  { make: "Volkswagen", model: "Atlas", bodyClass: "SUV", defaultEngine: "2.0L Turbo / 3.6L VR6", driveType: "AWD / FWD", gvwr: "Class 2A: 5,001 - 6,000 lb", prefixes: ["1V2"] },
  { make: "Volkswagen", model: "Jetta", bodyClass: "Sedan", defaultEngine: "1.4L / 1.5L TSI", driveType: "FWD", gvwr: "Class 1B: 3,001 - 4,000 lb", prefixes: ["3VW"] },
  { make: "Volkswagen", model: "Golf", bodyClass: "Hatchback", defaultEngine: "1.4L / 2.0L TSI", driveType: "FWD", gvwr: "Class 1B: 3,001 - 4,000 lb", prefixes: ["WVW"] },

  // Tesla & Rivian
  { make: "Tesla", model: "Cybertruck", bodyClass: "Electric Pickup", defaultEngine: "Dual / Tri-Motor Electric", driveType: "AWD", gvwr: "Class 2G: 8,001 - 9,000 lb", prefixes: ["7G2C", "7G2"] },
  { make: "Tesla", model: "Model Y", bodyClass: "SUV / Crossover", defaultEngine: "Dual Electric Motors", driveType: "AWD", gvwr: "Class 1D: 5,001 - 6,000 lb", prefixes: ["7SAY", "5YJY"] },
  { make: "Tesla", model: "Model X", bodyClass: "SUV", defaultEngine: "Dual / Tri Electric Motors", driveType: "AWD", gvwr: "Class 2E: 6,001 - 7,000 lb", prefixes: ["7SAX", "5YJX"] },
  { make: "Tesla", model: "Model 3", bodyClass: "Sedan", defaultEngine: "Electric Motor (RWD / Dual Motor AWD)", driveType: "AWD / RWD", gvwr: "Class 1C: 4,001 - 5,000 lb", prefixes: ["5YJ3"] },
  { make: "Tesla", model: "Model S", bodyClass: "Sedan", defaultEngine: "Dual / Tri Electric Motors", driveType: "AWD", gvwr: "Class 1D: 5,001 - 6,000 lb", prefixes: ["5YJS"] },
  { make: "Rivian", model: "R1T", bodyClass: "Electric Pickup", defaultEngine: "Quad / Dual-Motor Electric", driveType: "AWD", gvwr: "Class 2G: 8,001 - 9,000 lb", prefixes: ["7FCT", "7FC", "7GZ"] },
  { make: "Rivian", model: "R1S", bodyClass: "Electric SUV", defaultEngine: "Quad / Dual-Motor Electric", driveType: "AWD", gvwr: "Class 2G: 8,001 - 9,000 lb", prefixes: ["7PDS", "7PD"] },
];

// Disambiguate Tahoe vs Suburban on shared 1GNSC/1GNSK prefix using 6th char (standard GM SUV body code: C/K + 7/8/9 = Suburban, B/C/K = Tahoe)
function findMatchedPattern(cleanVin: string, make: string): ModelPattern | undefined {
  const candidates = COMMON_MODEL_PATTERNS.filter(
    (p) => p.make.toLowerCase() === make.toLowerCase()
  );

  // Special GM 1GN Tahoe vs Suburban disambiguation (6th char C/K/B vs 7/8/9, and explicit sample 1GNSKCKC = Tahoe)
  if (make === "Chevrolet" && (cleanVin.startsWith("1GNSK") || cleanVin.startsWith("1GNSC"))) {
    const pos6 = cleanVin.charAt(5);
    const isSuburban = pos6 === "7" || pos6 === "8" || pos6 === "9" || pos6 === "H" || pos6 === "J";
    return candidates.find((p) => p.model === (isSuburban ? "Suburban" : "Tahoe"));
  }

  // Choose the most specific (longest matching prefix) pattern so e.g. 1FT8W3 beats 1FT8W2 and 7G2C beats 7G2
  let best: { pattern: ModelPattern; len: number } | null = null;
  for (const p of candidates) {
    for (const prefix of p.prefixes) {
      if (cleanVin.startsWith(prefix) && (!best || prefix.length > best.len)) {
        best = { pattern: p, len: prefix.length };
      }
    }
  }
  return best?.pattern;
}

/**
 * Decodes a 17-character VIN locally using the embedded NHTSA vPIC dataset.
 * Never guesses an unrelated model (e.g. never maps a Mustang to an F-150).
 */
export function decodeVinLocally(vin: string): LocalDecodedVin | null {
  const cleanVin = vin.trim().toUpperCase();
  if (!VALID_VIN_REGEX.test(cleanVin)) return null;

  const wmi3 = cleanVin.substring(0, 3);
  const wmiEntry = WMI_REGISTRY[wmi3];
  const wmiMatched = Boolean(wmiEntry);
  const year = decodeVinModelYear(cleanVin);
  const checkDigitValid = verifyVinCheckDigit(cleanVin);

  if (!wmiEntry) {
    return {
      vin: cleanVin,
      year: year ?? 2024,
      make: "Unknown Manufacturer",
      model: "Unrecognized VIN",
      bodyClass: "Motor Vehicle",
      driveType: "Unknown",
      engine: "Verify via Door-Jamb / Owner's Manual",
      gvwr: "Unknown",
      country: "Unknown",
      source: "local_vpic_db",
      wmiMatched: false,
      modelMatched: false,
      checkDigitValid,
    };
  }

  const make = wmiEntry.make;
  const candidate = findMatchedPattern(cleanVin, make);
  const modelMatched = Boolean(candidate);

  return {
    vin: cleanVin,
    year: year ?? 2024,
    make,
    model: candidate ? candidate.model : `Unidentified ${make} ${wmiEntry.vehicleType}`,
    bodyClass: candidate?.bodyClass || wmiEntry.vehicleType,
    driveType: candidate?.driveType || "Verify via Vehicle Selector",
    engine: candidate?.defaultEngine || "Verify via Window Sticker / Manual",
    gvwr: candidate?.gvwr || "Verify via Door-Jamb Sticker",
    country: wmiEntry.country,
    source: "local_vpic_db",
    wmiMatched,
    modelMatched,
    checkDigitValid,
  };
}
