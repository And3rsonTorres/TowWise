import mongoose from "mongoose";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { isUnreleasedModelYear, normalizeModelName } from "./sanitize-all-db-trims.mjs";

dotenv.config({ path: ".env.local" });
dotenv.config();

const MAX_FACTORY_TOWING_LBS = 40_000;
const DRIFT_CAPACITY_THRESHOLD_LBS = 1_000;

/**
 * Audits a list of vehicle documents for schema mismatches, anachronisms,
 * malformed names, duplicates, typos, and >200-char trims.
 */
export function auditVehicles(all, source = "catalog") {
  const findings = [];
  const seenKeys = new Map();

  if (!Array.isArray(all)) {
    findings.push({
      source,
      year: 0,
      make: "(Schema)",
      model: "(Catalog)",
      trim: "(Root)",
      issue: "Catalog payload is not an array",
    });
    return findings;
  }

  for (const doc of all) {
    if (!doc || typeof doc !== "object") {
      findings.push({
        source,
        year: 0,
        make: "(Schema)",
        model: "(Invalid Document)",
        trim: "(Document)",
        issue: "Vehicle entry is null or not an object",
      });
      continue;
    }

    const year = doc.Year;
    const make = typeof doc.Make === "string" ? doc.Make : "";
    const model = typeof doc.Model === "string" ? doc.Model : "";
    const mkL = make.trim().toLowerCase();
    const mL = model.trim().toLowerCase();

    // 0. Core schema checks
    if (!Number.isInteger(year) || year < 1990 || year > 2100) {
      findings.push({
        source,
        year: Number.isFinite(year) ? year : 0,
        make: make || "(Missing)",
        model: model || "(Missing)",
        trim: "(Schema)",
        issue: `Invalid Year "${String(year)}" — expected integer in 1990..2100`,
      });
    }
    if (make.trim().length < 2 || make.trim().length > 60) {
      findings.push({
        source,
        year,
        make: make || "(Missing)",
        model: model || "(Missing)",
        trim: "(Schema)",
        issue: `Invalid Make "${make}" — expected 2..60 non-empty characters`,
      });
    }
    if (model.trim().length < 1 || model.trim().length > 60) {
      findings.push({
        source,
        year,
        make: make || "(Missing)",
        model: model || "(Missing)",
        trim: "(Schema)",
        issue: `Invalid Model "${model}" — expected 1..60 non-empty characters`,
      });
    }

    const hasTrimArray = Array.isArray(doc.Trim);
    const trims = hasTrimArray ? doc.Trim : [];
    if (!hasTrimArray) {
      findings.push({
        source,
        year,
        make,
        model,
        trim: "(Schema)",
        issue: "Vehicle Trim field is missing or not an array",
      });
    }

    // 1. Model-name integrity & duplicate detection
    const normalizedModel = normalizeModelName(model, make);
    if (model && normalizedModel !== model) {
      findings.push({
        source,
        year,
        make,
        model,
        trim: "(Model Name)",
        issue: `Malformed model name — should be "${normalizedModel}"`,
      });
    }

    if (Number.isInteger(year) && mkL && normalizedModel) {
      const key = `${year}__${mkL}__${normalizedModel.toLowerCase()}`;
      if (seenKeys.has(key)) {
        findings.push({
          source,
          year,
          make,
          model,
          trim: "(Duplicate)",
          issue: `Duplicate (Year, Make, Model) record collides with "${seenKeys.get(key)}"`,
        });
      } else {
        seenKeys.set(key, model);
      }
    }

    // 2. Unreleased model-year check
    if (Number.isInteger(year) && make && model && isUnreleasedModelYear(make, model, year)) {
      findings.push({
        source,
        year,
        make,
        model,
        trim: "(Model Year)",
        issue: `${make} ${model} did not exist in model year ${year}`,
      });
    }

    if (hasTrimArray && trims.length === 0) {
      findings.push({ source, year, make, model, trim: "(Empty)", issue: "Vehicle has 0 trims" });
    }

    for (const t of trims) {
      if (!t || typeof t !== "object") {
        findings.push({ source, year, make, model, trim: "(Schema)", issue: "Trim entry is not an object" });
        continue;
      }

      const trimName = typeof t.TrimName === "string" ? t.TrimName : "";
      const lower = trimName.toLowerCase();
      const rawCap = t["Max Towing Capacity"];
      const engine = typeof t.Engine === "string" ? t.Engine : "";

      if (trimName.trim().length === 0) {
        findings.push({ source, year, make, model, trim: "(Schema)", issue: "TrimName is missing or empty" });
      } else if (trimName.length > 200) {
        findings.push({
          source,
          year,
          make,
          model,
          trim: trimName.slice(0, 60) + "...",
          issue: `TrimName exceeds 200 chars (${trimName.length})`,
        });
      }

      if (typeof rawCap !== "number" || !Number.isFinite(rawCap) || rawCap < 0 || rawCap > MAX_FACTORY_TOWING_LBS) {
        findings.push({
          source,
          year,
          make,
          model,
          trim: trimName || "(Schema)",
          issue: `Invalid Max Towing Capacity "${String(rawCap)}" — expected finite number in 0..${MAX_FACTORY_TOWING_LBS}`,
        });
      }

      const cap = typeof rawCap === "number" && Number.isFinite(rawCap) ? rawCap : 0;

      const notesText = typeof t.Notes === "string" ? t.Notes : "";
      const driveText = typeof t.Drivetrain === "string" ? t.Drivetrain : "";
      const combinedText = `${trimName} ${engine}`;

      if (/twin\s+tubro/i.test(trimName) || /twin\s+tubro/i.test(engine)) {
        findings.push({ source, year, make, model, trim: trimName, issue: 'Typo "Twin Tubro" should be "Twin Turbo"' });
      }
      if (/\bHybrid\d+\.\d+L/i.test(trimName) || /\bTransit50\b/i.test(trimName) || /\d+\.\d+L[A-Za-z]/.test(combinedText)) {
        findings.push({ source, year, make, model, trim: trimName, issue: "Missing space / formatting typo in trim or engine name" });
      }
      if (/\b(?:(?:5\.0|6\.0|6\.2|6\.4)L\s*V-?(?:9|11|13)|(?:3\.2|3\.5|3\.6|4\.3)L\s*V-?(?:7|9|11)|2\.5L\s*I-?5)\b/i.test(combinedText)) {
        findings.push({ source, year, make, model, trim: trimName, issue: `Corrupted cylinder count in engine/trim ("${engine}")` });
      }
      if (/\b(?:rathing|equiped|availabel)\b/i.test(`${trimName} ${notesText}`)) {
        findings.push({ source, year, make, model, trim: trimName, issue: "Upstream spelling typo in trim or notes" });
      }
      if (/\(Not Available\)/i.test(trimName) || /^not\s+available$/i.test(driveText.trim())) {
        findings.push({ source, year, make, model, trim: trimName, issue: 'Placeholder "Not Available" drivetrain artifact' });
      }
      if (/Axle Ratio:\s*None\b/i.test(notesText) || /;\s*None\s*$/i.test(notesText) || /^None$/i.test(notesText.trim())) {
        findings.push({ source, year, make, model, trim: trimName, issue: 'Placeholder "None" artifact in Notes' });
      }
      if (t.AxleRatio && (String(t.AxleRatio).includes(",") || /^none$/i.test(String(t.AxleRatio).trim()) || /^\d{3}$/.test(String(t.AxleRatio).trim()))) {
        findings.push({ source, year, make, model, trim: trimName, issue: `Malformed AxleRatio "${t.AxleRatio}"` });
      }
      if (mkL === "audi" && mL.includes("e-tron") && engine.trim().toUpperCase() === "DAE") {
        findings.push({ source, year, make, model, trim: trimName, issue: 'Corrupted "DAE" engine placeholder on Audi e-tron' });
      }
      if (mkL === "gmc" && mL === "silverado 1500") {
        findings.push({ source, year, make, model, trim: trimName, issue: 'Misplaced Chevrolet model "Silverado 1500" under GMC' });
      }

      // 3. Factual OEM spec & powertrain anachronisms
      if (mkL === "ford" && mL === "f-150" && year >= 2024 && cap > 13500) {
        findings.push({ source, year, make, model, trim: trimName, issue: `2024+ Ford F-150 max tow is 13,500 lbs (found ${cap})` });
      }
      if (mkL === "ford" && mL === "f-150" && year >= 2024 && lower.includes("powerboost") && cap > 11200) {
        findings.push({ source, year, make, model, trim: trimName, issue: `2024+ F-150 PowerBoost max tow is 11,200 lbs (found ${cap})` });
      }
      if (mkL === "ford" && (mL.includes("f-250") || mL.includes("f-350")) && lower.includes("6.8l") && year >= 2020 && year < 2023) {
        findings.push({ source, year, make, model, trim: trimName, issue: "Ford 6.8L gas V8 launched on Super Duty in MY 2023" });
      }
      if (mkL === "ford" && (mL.includes("f-250") || mL.includes("f-350")) && lower.includes("6.2l") && year >= 2023) {
        findings.push({ source, year, make, model, trim: trimName, issue: "Ford 6.2L Boss V8 was discontinued after MY 2022" });
      }
      if ((mkL === "chevrolet" || mkL === "gmc") && mL.includes("2500hd") && year <= 2000 && lower.includes("duramax")) {
        findings.push({ source, year, make, model, trim: trimName, issue: "GM 6.6L Duramax launched in MY 2001, not MY 2000" });
      }
      if (mkL === "ram" && mL === "1500" && year >= 2024 && lower.includes("ecodiesel")) {
        findings.push({ source, year, make, model, trim: trimName, issue: "RAM 1500 3.0L EcoDiesel was discontinued after MY 2023" });
      }
      if (mkL === "tesla" && mL === "model x" && year < 2021 && lower.includes("plaid")) {
        findings.push({ source, year, make, model, trim: trimName, issue: "Tesla Model X Plaid launched in MY 2021" });
      }

      // 4. Trim-specific modern launch checks
      if (lower.includes("trailsport") && year < 2022) {
        findings.push({ source, year, make, model, trim: trimName, issue: "Honda TrailSport did not exist before 2022" });
      }
      if (lower.includes("timberline") && year < 2021) {
        findings.push({ source, year, make, model, trim: trimName, issue: "Ford Timberline did not exist before 2021" });
      }
      if (lower.includes("tremor") && mkL === "ford") {
        const isSuperDuty = mL.includes("f-250") || mL.includes("f-350");
        const minYear = isSuperDuty ? 2020 : 2021;
        if (year < minYear && year !== 2014) {
          findings.push({ source, year, make, model, trim: trimName, issue: "Tremor package not present in this year" });
        }
      }
      if (lower.includes("badlands") && year < 2021) {
        findings.push({ source, year, make, model, trim: trimName, issue: "Badlands introduced in 2021" });
      }
      if (lower.includes("at4x") && year < 2022) {
        findings.push({ source, year, make, model, trim: trimName, issue: "GMC AT4X introduced in 2022" });
      }
      if (lower.includes("at4") && !lower.includes("at4x") && year < 2019) {
        findings.push({ source, year, make, model, trim: trimName, issue: "GMC AT4 introduced in 2019" });
      }
      if (lower.includes("trailhawk") && year < 2014) {
        findings.push({ source, year, make, model, trim: trimName, issue: "Jeep Trailhawk did not exist before 2014" });
      }
      if (lower.includes("4xe") && year < 2021) {
        findings.push({ source, year, make, model, trim: trimName, issue: "Jeep 4xe launched in 2021" });
      }
      if (lower.includes("392") && year < 2021 && mkL === "jeep") {
        findings.push({ source, year, make, model, trim: trimName, issue: "Jeep Rubicon 392 launched in 2021" });
      }
      if (lower.includes("trx") && year < 2021 && mkL === "ram") {
        findings.push({ source, year, make, model, trim: trimName, issue: "Ram TRX launched in 2021" });
      }
      if (lower.includes("raptor r") && year < 2023) {
        findings.push({ source, year, make, model, trim: trimName, issue: "Raptor R launched in 2023" });
      }
      if (lower.includes("lightning") && year < 2022 && mkL === "ford" && year >= 2005) {
        findings.push({ source, year, make, model, trim: trimName, issue: "Ford F-150 Lightning EV launched in 2022 (SVT was 1999-2004)" });
      }
      if (lower.includes("wilderness")) {
        if (mL.includes("outback") && year < 2022) {
          findings.push({ source, year, make, model, trim: trimName, issue: "Outback Wilderness launched in 2022" });
        }
        if (mL.includes("forester") && year < 2022) {
          findings.push({ source, year, make, model, trim: trimName, issue: "Forester Wilderness launched in 2022" });
        }
        if (mL.includes("crosstrek") && year < 2024) {
          findings.push({ source, year, make, model, trim: trimName, issue: "Crosstrek Wilderness launched in 2024" });
        }
      }
      if (lower.includes("powerboost") && year < 2021) {
        findings.push({ source, year, make, model, trim: trimName, issue: "PowerBoost launched in 2021" });
      }
      if (lower.includes("hurricane")) {
        if (mkL === "ram" && year < 2025) {
          findings.push({ source, year, make, model, trim: trimName, issue: "RAM Hurricane inline-6 introduced in 2025" });
        }
        if (mkL === "jeep" && year < 2022) {
          findings.push({ source, year, make, model, trim: trimName, issue: "Jeep Wagoneer Hurricane inline-6 introduced in 2022" });
        }
      }
      if (lower.includes("i-force max") || lower.includes("iforce max")) {
        if (mL.includes("tundra") && year < 2022) {
          findings.push({ source, year, make, model, trim: trimName, issue: "Tundra i-FORCE MAX launched in 2022" });
        }
        if (mL.includes("tacoma") && year < 2024) {
          findings.push({ source, year, make, model, trim: trimName, issue: "Tacoma i-FORCE MAX launched in 2024" });
        }
      }
      if (lower.includes("trd pro") && year < 2015) {
        findings.push({ source, year, make, model, trim: trimName, issue: "Toyota TRD Pro lineup introduced in 2015" });
      }
      if (lower.includes("zr2")) {
        if (mL.includes("silverado") && year < 2022) {
          findings.push({ source, year, make, model, trim: trimName, issue: "Silverado ZR2 introduced in 2022" });
        }
        if (mL.includes("colorado") && year < 2017) {
          findings.push({ source, year, make, model, trim: trimName, issue: "Colorado ZR2 introduced in 2017" });
        }
      }
      if (lower.includes("trail boss") && year < 2019) {
        findings.push({ source, year, make, model, trim: trimName, issue: "Silverado Trail Boss introduced in 2019" });
      }
      if (lower.includes("pro-4x") && year < 2008) {
        findings.push({ source, year, make, model, trim: trimName, issue: "Nissan Pro-4X introduced in 2008" });
      }
      if (lower.includes("rebel") && year < 2015 && mkL === "ram") {
        findings.push({ source, year, make, model, trim: trimName, issue: "Ram Rebel introduced in 2015" });
      }
      if (lower.includes("denali ultimate") && year < 2023) {
        findings.push({ source, year, make, model, trim: trimName, issue: "Denali Ultimate introduced in 2023" });
      }
      if (lower.includes("high country") && year < 2014 && mkL === "chevrolet") {
        findings.push({ source, year, make, model, trim: trimName, issue: "Silverado High Country introduced in 2014" });
      }
      if (lower.includes("longhorn") && year < 2011) {
        findings.push({ source, year, make, model, trim: trimName, issue: "Longhorn introduced in 2011" });
      }
      if (lower.includes("dark horse") && year < 2024) {
        findings.push({ source, year, make, model, trim: trimName, issue: "Mustang Dark Horse introduced in 2024" });
      }
      if (lower.includes("prime") && mL.includes("rav4") && year < 2021) {
        findings.push({ source, year, make, model, trim: trimName, issue: "RAV4 Prime introduced in 2021" });
      }
    }
  }

  return findings;
}

function maxConventionalTowingOf(doc) {
  const trims = Array.isArray(doc?.Trim) ? doc.Trim : [];
  const conventional = trims.filter((t) => {
    const noteTow = String(t?.Notes || "").match(/Tow Type:\s*([^;]+)/i)?.[1] || "";
    const tt = String(t?.TowType || noteTow).toLowerCase();
    return !tt.includes("fifth wheel") && !tt.includes("5th wheel") && !tt.includes("gooseneck");
  });
  const pool = conventional.length > 0 ? conventional : trims;
  let maxCap = 0;
  for (const t of pool) {
    const cap = Number(t?.["Max Towing Capacity"]);
    if (Number.isFinite(cap) && cap > maxCap) maxCap = cap;
  }
  return maxCap;
}

/**
 * Compares overlapping (Year, Make, Model) entries between the bundled offline catalog
 * and MongoDB Atlas to surface severe conventional max-capacity drift (> 1,000 lbs).
 */
export function detectCatalogDrift(offlineVehicles, atlasVehicles, thresholdLbs = DRIFT_CAPACITY_THRESHOLD_LBS) {
  const driftFindings = [];
  if (!Array.isArray(offlineVehicles) || !Array.isArray(atlasVehicles)) return driftFindings;

  const atlasMap = new Map();
  for (const doc of atlasVehicles) {
    if (!doc || typeof doc !== "object") continue;
    const key = `${doc.Year}__${String(doc.Make || "").trim().toLowerCase()}__${normalizeModelName(String(doc.Model || "")).toLowerCase()}`;
    atlasMap.set(key, doc);
  }

  for (const offDoc of offlineVehicles) {
    if (!offDoc || typeof offDoc !== "object") continue;
    const key = `${offDoc.Year}__${String(offDoc.Make || "").trim().toLowerCase()}__${normalizeModelName(String(offDoc.Model || "")).toLowerCase()}`;
    const atlasDoc = atlasMap.get(key);
    if (!atlasDoc) continue;

    const offlineMax = maxConventionalTowingOf(offDoc);
    const atlasMax = maxConventionalTowingOf(atlasDoc);
    const delta = Math.abs(offlineMax - atlasMax);
    if (delta > thresholdLbs) {
      driftFindings.push({
        source: "drift",
        year: offDoc.Year,
        make: offDoc.Make,
        model: offDoc.Model,
        trim: "(Atlas vs Offline)",
        issue: `Max conventional towing capacity drift of ${delta.toLocaleString()} lbs (offline=${offlineMax.toLocaleString()} lbs vs Atlas=${atlasMax.toLocaleString()} lbs)`,
      });
    }
  }

  return driftFindings;
}

function countUniqueTrims(vehicles) {
  const uniqueTrims = new Set();
  for (const doc of vehicles || []) {
    for (const t of doc?.Trim || []) {
      if (t?.TrimName) uniqueTrims.add(t.TrimName);
    }
  }
  return uniqueTrims.size;
}

/**
 * Runs structured integrity checks across one or both catalog sources (offline + Atlas)
 * and computes cross-source drift when both are supplied.
 */
export function auditCatalogSources({ offlineVehicles = null, atlasVehicles = null, fileVehicles = null, fileLabel = "file" }) {
  const sources = [];

  if (fileVehicles !== null) {
    sources.push({
      name: fileLabel,
      count: Array.isArray(fileVehicles) ? fileVehicles.length : 0,
      uniqueTrims: countUniqueTrims(fileVehicles),
      findings: auditVehicles(fileVehicles, fileLabel),
    });
  } else {
    if (offlineVehicles !== null) {
      sources.push({
        name: "offline",
        count: Array.isArray(offlineVehicles) ? offlineVehicles.length : 0,
        uniqueTrims: countUniqueTrims(offlineVehicles),
        findings: auditVehicles(offlineVehicles, "offline"),
      });
    }
    if (atlasVehicles !== null) {
      sources.push({
        name: "atlas",
        count: Array.isArray(atlasVehicles) ? atlasVehicles.length : 0,
        uniqueTrims: countUniqueTrims(atlasVehicles),
        findings: auditVehicles(atlasVehicles, "atlas"),
      });
    }
  }

  const driftFindings =
    offlineVehicles !== null && atlasVehicles !== null
      ? detectCatalogDrift(offlineVehicles, atlasVehicles)
      : [];

  const allFindings = [
    ...sources.flatMap((s) => s.findings),
    ...driftFindings,
  ];

  return {
    sources,
    driftFindings,
    allFindings,
    totalFindings: allFindings.length,
  };
}

async function runAudit() {
  const args = process.argv.slice(2);
  const offlineOnly = args.includes("--offline");
  const atlasOnly = args.includes("--atlas-only");
  const noFail = args.includes("--no-fail");
  const fileIdx = args.indexOf("--file");
  const filePath = fileIdx >= 0 ? args[fileIdx + 1] : null;

  let offlineVehicles = null;
  let atlasVehicles = null;
  let fileVehicles = null;
  let fileLabel = "file";

  if (filePath) {
    const resolved = path.resolve(filePath);
    fileVehicles = JSON.parse(fs.readFileSync(resolved, "utf-8"));
    fileLabel = resolved;
    console.log(`Auditing JSON file (${resolved}): ${fileVehicles.length} documents`);
  } else {
    if (!atlasOnly) {
      const mod = await import("../app/lib/data/vehicleData.ts");
      offlineVehicles = mod.SERVERLESS_VEHICLES;
      console.log(`Auditing bundled offline catalog (app/lib/data/vehicleData.ts): ${offlineVehicles.length} documents`);
    }

    const uri = process.env.TOWING_URI?.trim();
    if (!offlineOnly && uri) {
      await mongoose.connect(uri);
      try {
        const col = mongoose.connection.db.collection("capacities");
        atlasVehicles = await col.find({}).toArray();
        console.log(`Auditing MongoDB Atlas (Towing/capacities): ${atlasVehicles.length} documents`);
      } finally {
        await mongoose.disconnect();
      }
    } else if (atlasOnly) {
      console.error("No TOWING_URI found for --atlas-only mode.");
      process.exit(1);
    } else if (!offlineOnly) {
      console.log("MongoDB Atlas audit skipped (TOWING_URI not set) — offline catalog verified.");
    }
  }

  const report = auditCatalogSources({
    offlineVehicles,
    atlasVehicles,
    fileVehicles,
    fileLabel,
  });

  for (const s of report.sources) {
    console.log(`  [${s.name}] ${s.count} documents · ${s.uniqueTrims} unique trims · ${s.findings.length} finding(s)`);
  }
  if (offlineVehicles && atlasVehicles) {
    console.log(`  [drift] ${report.driftFindings.length} Atlas vs. offline capacity drift finding(s)`);
  }

  console.log(`\nFound ${report.totalFindings} potential anachronisms / schema / drift issues:`);
  for (const f of report.allFindings.slice(0, 100)) {
    console.log(`- [${f.source}][${f.year}] ${f.make} ${f.model} -> "${f.trim}": ${f.issue}`);
  }
  if (report.totalFindings > 100) {
    console.log(`...and ${report.totalFindings - 100} more.`);
  }

  const totalUniqueTrims = report.sources.reduce((sum, s) => sum + s.uniqueTrims, 0);
  console.log(`\nTotal unique TrimNames audited: ${totalUniqueTrims}`);

  if (!noFail && report.totalFindings > 0) {
    process.exit(1);
  }
}

if (process.argv[1] && process.argv[1].endsWith("audit-db-trims.mjs")) {
  runAudit().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
