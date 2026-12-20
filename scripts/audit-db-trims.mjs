import mongoose from "mongoose";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { isUnreleasedModelYear, normalizeModelName } from "./sanitize-all-db-trims.mjs";

dotenv.config({ path: ".env.local" });
dotenv.config();

/**
 * Audits a list of vehicle documents for anachronisms, malformed names, duplicates, and >200-char trims.
 */
export function auditVehicles(all) {
  const findings = [];
  const seenKeys = new Map();

  for (const doc of all) {
    const year = doc.Year;
    const make = String(doc.Make || "");
    const model = String(doc.Model || "");
    const mkL = make.toLowerCase();
    const mL = model.toLowerCase();
    const trims = Array.isArray(doc.Trim) ? doc.Trim : [];

    // 1. Model-name integrity & duplicate detection
    const normalizedModel = normalizeModelName(model);
    if (normalizedModel !== model) {
      findings.push({
        year,
        make,
        model,
        trim: "(Model Name)",
        issue: `Malformed model name — should be "${normalizedModel}"`,
      });
    }

    const key = `${year}__${mkL}__${normalizedModel.toLowerCase()}`;
    if (seenKeys.has(key)) {
      findings.push({
        year,
        make,
        model,
        trim: "(Duplicate)",
        issue: `Duplicate (Year, Make, Model) record collides with "${seenKeys.get(key)}"`,
      });
    } else {
      seenKeys.set(key, model);
    }

    // 2. Unreleased model-year check
    if (isUnreleasedModelYear(make, model, year)) {
      findings.push({
        year,
        make,
        model,
        trim: "(Model Year)",
        issue: `${make} ${model} did not exist in model year ${year}`,
      });
    }

    if (trims.length === 0) {
      findings.push({ year, make, model, trim: "(Empty)", issue: "Vehicle has 0 trims" });
    }

    for (const t of trims) {
      const trimName = String(t.TrimName || "");
      const lower = trimName.toLowerCase();
      const cap = Number(t["Max Towing Capacity"] ?? 0);
      const engine = String(t.Engine || "");

      if (trimName.length > 200) {
        findings.push({ year, make, model, trim: trimName.slice(0, 60) + "...", issue: `TrimName exceeds 200 chars (${trimName.length})` });
      }
      if (/twin\s+tubro/i.test(trimName) || /twin\s+tubro/i.test(engine)) {
        findings.push({ year, make, model, trim: trimName, issue: 'Typo "Twin Tubro" should be "Twin Turbo"' });
      }
      if (/\bHybrid\d+\.\d+L/i.test(trimName) || /\bTransit50\b/i.test(trimName)) {
        findings.push({ year, make, model, trim: trimName, issue: "Missing space / scraper typo in trim name" });
      }
      if (mkL === "audi" && mL.includes("e-tron") && engine.trim().toUpperCase() === "DAE") {
        findings.push({ year, make, model, trim: trimName, issue: 'Corrupted "DAE" engine placeholder on Audi e-tron' });
      }

      // 3. Factual OEM spec & powertrain anachronisms
      if (mkL === "ford" && mL === "f-150" && year >= 2024 && cap > 13500) {
        findings.push({ year, make, model, trim: trimName, issue: `2024+ Ford F-150 max tow is 13,500 lbs (found ${cap})` });
      }
      if (mkL === "ford" && mL === "f-150" && year >= 2024 && lower.includes("powerboost") && cap > 11200) {
        findings.push({ year, make, model, trim: trimName, issue: `2024+ F-150 PowerBoost max tow is 11,200 lbs (found ${cap})` });
      }
      if (mkL === "ford" && (mL.includes("f-250") || mL.includes("f-350")) && lower.includes("6.8l") && year >= 2020 && year < 2023) {
        findings.push({ year, make, model, trim: trimName, issue: "Ford 6.8L gas V8 launched on Super Duty in MY 2023" });
      }
      if (mkL === "ford" && (mL.includes("f-250") || mL.includes("f-350")) && lower.includes("6.2l") && year >= 2023) {
        findings.push({ year, make, model, trim: trimName, issue: "Ford 6.2L Boss V8 was discontinued after MY 2022" });
      }
      if ((mkL === "chevrolet" || mkL === "gmc") && mL.includes("2500hd") && year <= 2000 && lower.includes("duramax")) {
        findings.push({ year, make, model, trim: trimName, issue: "GM 6.6L Duramax launched in MY 2001, not MY 2000" });
      }
      if (mkL === "ram" && mL === "1500" && year >= 2024 && lower.includes("ecodiesel")) {
        findings.push({ year, make, model, trim: trimName, issue: "RAM 1500 3.0L EcoDiesel was discontinued after MY 2023" });
      }
      if (mkL === "tesla" && mL === "model x" && year < 2021 && lower.includes("plaid")) {
        findings.push({ year, make, model, trim: trimName, issue: "Tesla Model X Plaid launched in MY 2021" });
      }

      // 4. Trim-specific modern launch checks
      if (lower.includes("trailsport") && year < 2022) {
        findings.push({ year, make, model, trim: trimName, issue: "Honda TrailSport did not exist before 2022" });
      }
      if (lower.includes("timberline") && year < 2021) {
        findings.push({ year, make, model, trim: trimName, issue: "Ford Timberline did not exist before 2021" });
      }
      if (lower.includes("tremor") && mkL === "ford") {
        const isSuperDuty = mL.includes("f-250") || mL.includes("f-350");
        const minYear = isSuperDuty ? 2020 : 2021;
        if (year < minYear && year !== 2014) {
          findings.push({ year, make, model, trim: trimName, issue: "Tremor package not present in this year" });
        }
      }
      if (lower.includes("badlands") && year < 2021) {
        findings.push({ year, make, model, trim: trimName, issue: "Badlands introduced in 2021" });
      }
      if (lower.includes("at4x") && year < 2022) {
        findings.push({ year, make, model, trim: trimName, issue: "GMC AT4X introduced in 2022" });
      }
      if (lower.includes("at4") && !lower.includes("at4x") && year < 2019) {
        findings.push({ year, make, model, trim: trimName, issue: "GMC AT4 introduced in 2019" });
      }
      if (lower.includes("trailhawk") && year < 2014) {
        findings.push({ year, make, model, trim: trimName, issue: "Jeep Trailhawk did not exist before 2014" });
      }
      if (lower.includes("4xe") && year < 2021) {
        findings.push({ year, make, model, trim: trimName, issue: "Jeep 4xe launched in 2021" });
      }
      if (lower.includes("392") && year < 2021 && mkL === "jeep") {
        findings.push({ year, make, model, trim: trimName, issue: "Jeep Rubicon 392 launched in 2021" });
      }
      if (lower.includes("trx") && year < 2021 && mkL === "ram") {
        findings.push({ year, make, model, trim: trimName, issue: "Ram TRX launched in 2021" });
      }
      if (lower.includes("raptor r") && year < 2023) {
        findings.push({ year, make, model, trim: trimName, issue: "Raptor R launched in 2023" });
      }
      if (lower.includes("lightning") && year < 2022 && mkL === "ford" && year >= 2005) {
        findings.push({ year, make, model, trim: trimName, issue: "Ford F-150 Lightning EV launched in 2022 (SVT was 1999-2004)" });
      }
      if (lower.includes("wilderness")) {
        if (mL.includes("outback") && year < 2022) {
          findings.push({ year, make, model, trim: trimName, issue: "Outback Wilderness launched in 2022" });
        }
        if (mL.includes("forester") && year < 2022) {
          findings.push({ year, make, model, trim: trimName, issue: "Forester Wilderness launched in 2022" });
        }
        if (mL.includes("crosstrek") && year < 2024) {
          findings.push({ year, make, model, trim: trimName, issue: "Crosstrek Wilderness launched in 2024" });
        }
      }
      if (lower.includes("powerboost") && year < 2021) {
        findings.push({ year, make, model, trim: trimName, issue: "PowerBoost launched in 2021" });
      }
      if (lower.includes("hurricane")) {
        if (mkL === "ram" && year < 2025) {
          findings.push({ year, make, model, trim: trimName, issue: "RAM Hurricane inline-6 introduced in 2025" });
        }
        if (mkL === "jeep" && year < 2022) {
          findings.push({ year, make, model, trim: trimName, issue: "Jeep Wagoneer Hurricane inline-6 introduced in 2022" });
        }
      }
      if (lower.includes("i-force max") || lower.includes("iforce max")) {
        if (mL.includes("tundra") && year < 2022) {
          findings.push({ year, make, model, trim: trimName, issue: "Tundra i-FORCE MAX launched in 2022" });
        }
        if (mL.includes("tacoma") && year < 2024) {
          findings.push({ year, make, model, trim: trimName, issue: "Tacoma i-FORCE MAX launched in 2024" });
        }
      }
      if (lower.includes("trd pro") && year < 2015) {
        findings.push({ year, make, model, trim: trimName, issue: "Toyota TRD Pro lineup introduced in 2015" });
      }
      if (lower.includes("zr2")) {
        if (mL.includes("silverado") && year < 2022) {
          findings.push({ year, make, model, trim: trimName, issue: "Silverado ZR2 introduced in 2022" });
        }
        if (mL.includes("colorado") && year < 2017) {
          findings.push({ year, make, model, trim: trimName, issue: "Colorado ZR2 introduced in 2017" });
        }
      }
      if (lower.includes("trail boss") && year < 2019) {
        findings.push({ year, make, model, trim: trimName, issue: "Silverado Trail Boss introduced in 2019" });
      }
      if (lower.includes("pro-4x") && year < 2008) {
        findings.push({ year, make, model, trim: trimName, issue: "Nissan Pro-4X introduced in 2008" });
      }
      if (lower.includes("rebel") && year < 2015 && mkL === "ram") {
        findings.push({ year, make, model, trim: trimName, issue: "Ram Rebel introduced in 2015" });
      }
      if (lower.includes("denali ultimate") && year < 2023) {
        findings.push({ year, make, model, trim: trimName, issue: "Denali Ultimate introduced in 2023" });
      }
      if (lower.includes("high country") && year < 2014 && mkL === "chevrolet") {
        findings.push({ year, make, model, trim: trimName, issue: "Silverado High Country introduced in 2014" });
      }
      if (lower.includes("longhorn") && year < 2011) {
        findings.push({ year, make, model, trim: trimName, issue: "Longhorn introduced in 2011" });
      }
      if (lower.includes("dark horse") && year < 2024) {
        findings.push({ year, make, model, trim: trimName, issue: "Mustang Dark Horse introduced in 2024" });
      }
      if (lower.includes("prime") && mL.includes("rav4") && year < 2021) {
        findings.push({ year, make, model, trim: trimName, issue: "RAV4 Prime introduced in 2021" });
      }
    }
  }

  return findings;
}

async function runAudit() {
  const args = process.argv.slice(2);
  const offline = args.includes("--offline");
  const strict = args.includes("--strict");
  const fileIdx = args.indexOf("--file");
  const filePath = fileIdx >= 0 ? args[fileIdx + 1] : null;

  let all = [];

  if (filePath) {
    const resolved = path.resolve(filePath);
    all = JSON.parse(fs.readFileSync(resolved, "utf-8"));
    console.log(`Auditing JSON file (${resolved}): ${all.length} documents`);
  } else if (offline) {
    const mod = await import("../app/lib/data/vehicleData.ts");
    all = mod.SERVERLESS_VEHICLES;
    console.log(`Auditing offline SERVERLESS_VEHICLES catalog: ${all.length} documents`);
  } else {
    const uri = process.env.TOWING_URI;
    if (!uri) {
      console.error("No TOWING_URI found. Use --offline or --file <path> to audit locally.");
      process.exit(1);
    }
    await mongoose.connect(uri);
    const col = mongoose.connection.db.collection("capacities");
    all = await col.find({}).toArray();
    console.log(`Total documents in capacities: ${all.length}`);
    await mongoose.disconnect();
  }

  const findings = auditVehicles(all);

  console.log(`\nFound ${findings.length} potential anachronisms / data-integrity issues:`);
  for (const f of findings.slice(0, 100)) {
    console.log(`- [${f.year}] ${f.make} ${f.model} -> "${f.trim}": ${f.issue}`);
  }
  if (findings.length > 100) {
    console.log(`...and ${findings.length - 100} more.`);
  }

  const uniqueTrims = new Set();
  for (const doc of all) {
    for (const t of doc.Trim || []) {
      if (t.TrimName) uniqueTrims.add(t.TrimName);
    }
  }
  console.log(`\nTotal unique TrimNames audited: ${uniqueTrims.size}`);

  if (strict && findings.length > 0) {
    process.exit(1);
  }
}

if (process.argv[1] && process.argv[1].endsWith("audit-db-trims.mjs")) {
  runAudit().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
