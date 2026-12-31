import mongoose from "mongoose";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { SERVERLESS_VEHICLES } from "../app/lib/data/vehicleData.ts";
import {
  getGenerationAccurateTrims,
  isUnreleasedModelYear,
  normalizeMakeName,
  normalizeModelName,
  resolveCanonicalVehicle,
  sanitizeTrimRecord,
} from "./sanitize-all-db-trims.mjs";
import { auditVehicles } from "./audit-db-trims.mjs";

dotenv.config({ path: ".env.local" });
dotenv.config();

const URI = process.env.TOWING_URI;

const CORE_30_BRANDS = new Set([
  "Acura", "Audi", "BMW", "Buick", "Cadillac", "Chevrolet", "Chrysler", "Dodge",
  "Ford", "GMC", "Honda", "Hyundai", "Infiniti", "Jeep", "Kia", "Land Rover",
  "Lexus", "Lincoln", "Mazda", "Mercedes-Benz", "Mitsubishi", "Nissan", "Porsche",
  "RAM", "Rivian", "Subaru", "Tesla", "Toyota", "Volkswagen", "Volvo",
]);

const TrimSchema = new mongoose.Schema({
  Engine: { type: String, required: true },
  Notes: { type: String, required: true },
  "Max Towing Capacity": { type: Number, required: true },
  TrimName: { type: String, required: true },
  Transmission: { type: String },
  Drivetrain: { type: String },
  TowType: { type: String },
  AxleRatio: { type: String },
});

const vehicleSchema = new mongoose.Schema({
  Year: { type: Number, required: true },
  Make: { type: String, required: true },
  Model: { type: String, required: true },
  Trim: [TrimSchema],
});
vehicleSchema.index({ Year: 1, Make: 1, Model: 1 });
vehicleSchema.index({ Make: 1, Model: 1, Year: -1 });
vehicleSchema.index({ "Trim.Max Towing Capacity": -1, Year: -1 });
vehicleSchema.index({ "Trim.TowType": 1, "Trim.Max Towing Capacity": -1 });

const Capacities =
  mongoose.models.Capacities || mongoose.model("Capacities", vehicleSchema, "capacities");

function matchesSingleWave(year, make, wave) {
  if (!wave || wave === "all") return true;
  if (wave === "wave_0") return year >= 2020 && year <= 2027 && CORE_30_BRANDS.has(make);
  if (wave === "wave_1") return year >= 2017 && year <= 2019 && CORE_30_BRANDS.has(make);
  if (wave === "wave_2") return year >= 2014 && year <= 2016 && CORE_30_BRANDS.has(make);
  if (wave === "wave_3") return year >= 2010 && year <= 2013 && CORE_30_BRANDS.has(make);
  if (wave === "wave_4") return year >= 2005 && year <= 2009 && CORE_30_BRANDS.has(make);
  if (wave === "wave_5") return year >= 1999 && year <= 2004 && CORE_30_BRANDS.has(make);
  if (wave === "wave_6") return !CORE_30_BRANDS.has(make);
  return true;
}

function matchesWave(year, make, waveArg) {
  if (!waveArg || waveArg === "all") return true;
  const parts = String(waveArg)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.some((w) => matchesSingleWave(year, make, w));
}

function dedupeAndSortTrims(trims) {
  const seen = new Set();
  const out = [];
  for (const t of trims) {
    const key = `${t.TrimName}|${t.Engine}|${t.Drivetrain}|${t["Max Towing Capacity"]}|${t.TowType || ""}|${t.AxleRatio || ""}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  return out.sort((a, b) => (Number(b["Max Towing Capacity"]) || 0) - (Number(a["Max Towing Capacity"]) || 0));
}

function loadDataset() {
  const args = process.argv.slice(2);
  const fromJsonIdx = args.indexOf("--from-json");
  const jsonPath = fromJsonIdx >= 0 ? args[fromJsonIdx + 1] : null;
  const waveIdx = args.indexOf("--wave");
  const wave = waveIdx >= 0 ? args[waveIdx + 1] : "all";

  const byKey = new Map();
  const curatedKeys = new Set();

  // 1. Curated baseline from SERVERLESS_VEHICLES (always kept for 0-drift parity)
  for (const v of SERVERLESS_VEHICLES) {
    const cleanMake = normalizeMakeName(v.Make);
    const cleanModel = normalizeModelName(v.Model, cleanMake);
    if (isUnreleasedModelYear(cleanMake, cleanModel, v.Year)) continue;
    const key = `${v.Year}__${cleanMake.toLowerCase()}__${cleanModel.toLowerCase()}`;
    curatedKeys.add(key);
    byKey.set(key, {
      Year: v.Year,
      Make: cleanMake,
      Model: cleanModel,
      Trim: dedupeAndSortTrims((v.Trim || []).map((t) => sanitizeTrimRecord(t, cleanMake, cleanModel))),
    });
  }

  // 2. Optionally merge Extended NHTSA vPIC Analysis JSON records (filtered by --wave)
  if (jsonPath) {
    const resolved = path.resolve(jsonPath);
    const raw = JSON.parse(fs.readFileSync(resolved, "utf-8"));
    console.log(
      `Merging Extended NHTSA vPIC Analysis dataset (${raw.length} records, wave=${wave}) from ${resolved}...`
    );

    const groupedCandidates = new Map();
    for (const v of raw) {
      if (!v?.Year || !v?.Make || !v?.Model) continue;
      for (const rawTrim of v.Trim || []) {
        const resolvedRec = resolveCanonicalVehicle(v.Year, v.Make, v.Model, rawTrim);
        const cleanMake = resolvedRec.Make;
        const cleanModel = resolvedRec.Model;
        if (isUnreleasedModelYear(cleanMake, cleanModel, v.Year)) continue;
        if (!matchesWave(v.Year, cleanMake, wave)) continue;

        const cleaned = sanitizeTrimRecord(resolvedRec.Trim, cleanMake, cleanModel);
        const singleAudit = auditVehicles([{ Year: v.Year, Make: cleanMake, Model: cleanModel, Trim: [cleaned] }], "merge");
        if (singleAudit.length > 0) continue;

        const key = `${v.Year}__${cleanMake.toLowerCase()}__${cleanModel.toLowerCase()}`;
        if (!groupedCandidates.has(key)) {
          groupedCandidates.set(key, { Year: v.Year, Make: cleanMake, Model: cleanModel, Trim: [] });
        }
        groupedCandidates.get(key).Trim.push(cleaned);
      }
    }

    for (const [key, candidate] of groupedCandidates.entries()) {
      const existing = byKey.get(key);
      if (existing && curatedKeys.has(key)) {
        // Enrich overlapping curated vehicles with valid granular trims without exceeding curated conventional max ceiling
        const existingConvMax = Math.max(
          0,
          ...existing.Trim.map((t) => Number(t["Max Towing Capacity"]) || 0)
        );
        const compatibleAdditions = candidate.Trim.filter((t) => {
          const tt = String(t.TowType || "").toLowerCase();
          const isInBed = tt.includes("fifth wheel") || tt.includes("gooseneck");
          const cap = Number(t["Max Towing Capacity"]) || 0;
          return isInBed || cap <= existingConvMax + 500;
        });
        if (compatibleAdditions.length > 0) {
          existing.Trim = dedupeAndSortTrims([...existing.Trim, ...compatibleAdditions]);
        }
        continue;
      }

      if (existing) {
        existing.Trim = dedupeAndSortTrims([...existing.Trim, ...candidate.Trim]);
        continue;
      }

      const accurate = getGenerationAccurateTrims(candidate.Make, candidate.Model, candidate.Year);
      const trims = candidate.Trim.length > 0
        ? dedupeAndSortTrims(candidate.Trim)
        : accurate
          ? dedupeAndSortTrims(accurate.map((t) => sanitizeTrimRecord(t, candidate.Make, candidate.Model)))
          : [];
      if (!trims.length) continue;

      byKey.set(key, {
        Year: candidate.Year,
        Make: candidate.Make,
        Model: candidate.Model,
        Trim: trims,
      });
    }
  }

  return Array.from(byKey.values());
}

async function seed() {
  const dryRun = process.argv.includes("--dry-run");
  const dataset = loadDataset();
  const findings = auditVehicles(dataset, "seed-preview");
  console.log(`Prepared ${dataset.length} vehicles (${dataset.reduce((s, v) => s + v.Trim.length, 0)} trims), audit findings: ${findings.length}`);
  if (findings.length > 0) {
    for (const f of findings.slice(0, 20)) {
      console.error(`  - [${f.year}] ${f.make} ${f.model} -> "${f.trim}": ${f.issue}`);
    }
    process.exit(1);
  }
  if (dryRun) {
    console.log("Dry run complete — zero Atlas mutations performed.");
    process.exit(0);
  }

  if (!URI) {
    console.error("Error: Please set TOWING_URI in your .env or .env.local file to run the database seeder.");
    process.exit(1);
  }

  try {
    console.log("Connecting to MongoDB Atlas...");
    await mongoose.connect(URI);
    console.log("Connected successfully!");

    console.log("Ensuring compound indexes on 'capacities' collection...");
    await Capacities.syncIndexes();

    const replaceAll = process.argv.includes("--replace-all");
    if (replaceAll) {
      console.log("Replacing existing vehicle capacities collection...");
      await Capacities.deleteMany({});
      const inserted = await Capacities.insertMany(dataset);
      console.log(`Successfully seeded ${inserted.length} vehicles into MongoDB Atlas!`);
    } else {
      console.log(`Upserting ${dataset.length} verified vehicles into 'capacities' collection...`);
      const ops = dataset.map((doc) => ({
        updateOne: {
          filter: { Year: doc.Year, Make: doc.Make, Model: doc.Model },
          update: { $set: doc },
          upsert: true,
        },
      }));
      for (let i = 0; i < ops.length; i += 250) {
        await Capacities.bulkWrite(ops.slice(i, i + 250), { ordered: false });
      }
      const total = await Capacities.countDocuments();
      console.log(`Successfully synchronized ${dataset.length} vehicles (collection total: ${total})!`);
    }

    await mongoose.disconnect();
    console.log("Disconnected from MongoDB. Synchronization complete.");
    process.exit(0);
  } catch (err) {
    console.error("Synchronization failed:", err);
    process.exit(1);
  }
}

seed();
