import mongoose from "mongoose";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { SERVERLESS_VEHICLES } from "../app/lib/data/vehicleData.ts";
import {
  getGenerationAccurateTrims,
  isUnreleasedModelYear,
  normalizeModelName,
  sanitizeTrimRecord,
} from "./sanitize-all-db-trims.mjs";

dotenv.config({ path: ".env.local" });
dotenv.config();

const URI = process.env.TOWING_URI;

const TrimSchema = new mongoose.Schema({
  Engine: { type: String, required: true },
  Notes: { type: String, required: true },
  "Max Towing Capacity": { type: Number, required: true },
  TrimName: { type: String, required: true },
  Transmission: { type: String },
  Drivetrain: { type: String },
});

const vehicleSchema = new mongoose.Schema({
  Year: { type: Number, required: true },
  Make: { type: String, required: true },
  Model: { type: String, required: true },
  Trim: [TrimSchema],
});

const Capacities =
  mongoose.models.Capacities || mongoose.model("Capacities", vehicleSchema, "capacities");

function loadDataset() {
  const args = process.argv.slice(2);
  const fromJsonIdx = args.indexOf("--from-json");
  const jsonPath = fromJsonIdx >= 0 ? args[fromJsonIdx + 1] : null;

  const byKey = new Map();

  // Start with embedded SERVERLESS_VEHICLES as the verified baseline
  for (const v of SERVERLESS_VEHICLES) {
    const cleanModel = normalizeModelName(v.Model);
    if (isUnreleasedModelYear(v.Make, cleanModel, v.Year)) continue;
    const key = `${v.Year}__${v.Make.toLowerCase()}__${cleanModel.toLowerCase()}`;
    byKey.set(key, {
      ...v,
      Model: cleanModel,
      Trim: (v.Trim || []).map((t) => sanitizeTrimRecord(t, v.Make, cleanModel)),
    });
  }

  // Optionally merge additional records from an external JSON file (e.g. TowWisePY/data/scraped_vehicles.json)
  if (jsonPath) {
    const resolved = path.resolve(jsonPath);
    const raw = JSON.parse(fs.readFileSync(resolved, "utf-8"));
    console.log(`Merging sanitized external JSON dataset (${raw.length} records) from ${resolved}...`);
    for (const v of raw) {
      if (!v?.Year || !v?.Make || !v?.Model) continue;
      const cleanModel = normalizeModelName(v.Model);
      if (isUnreleasedModelYear(v.Make, cleanModel, v.Year)) continue;
      const key = `${v.Year}__${v.Make.toLowerCase()}__${cleanModel.toLowerCase()}`;
      if (byKey.has(key)) continue; // Prefer curated SERVERLESS_VEHICLES specs when overlapping

      const accurate = getGenerationAccurateTrims(v.Make, cleanModel, v.Year);
      const trims = accurate
        ? accurate
        : (v.Trim || []).map((t) => sanitizeTrimRecord(t, v.Make, cleanModel));
      if (!trims.length) continue;

      byKey.set(key, {
        Year: v.Year,
        Make: v.Make,
        Model: cleanModel,
        Trim: trims,
      });
    }
  }

  return Array.from(byKey.values());
}

async function seed() {
  if (!URI) {
    console.error("Error: Please set TOWING_URI in your .env or .env.local file to run the database seeder.");
    process.exit(1);
  }

  const dataset = loadDataset();

  try {
    console.log("Connecting to MongoDB Atlas...");
    await mongoose.connect(URI);
    console.log("Connected successfully!");

    console.log("Clearing existing vehicle capacities collection...");
    await Capacities.deleteMany({});

    console.log(`Seeding ${dataset.length} sanitized vehicles into 'capacities' collection...`);
    const inserted = await Capacities.insertMany(dataset);
    console.log(`Successfully seeded ${inserted.length} vehicles into MongoDB!`);

    await mongoose.disconnect();
    console.log("Disconnected from MongoDB. Database seeding complete.");
    process.exit(0);
  } catch (err) {
    console.error("Seeding failed:", err);
    process.exit(1);
  }
}

seed();
