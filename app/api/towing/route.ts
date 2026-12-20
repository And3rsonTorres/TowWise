import ConnectDB from "@/app/lib/mongo";
import VehicleModel from "@/app/models/Towing";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { TowingSchema } from "@/app/lib/utils/Validations";
import { SERVERLESS_VEHICLES } from "@/app/lib/data/vehicleData";
import { Vehicles } from "@/app/lib/Types";
import { exactCi, guardRequest } from "@/app/lib/utils/guard";

/**
 * Calculates estimated safe towing capacity based on vehicle class, engine, and drive type
 * when a model is dynamically resolved via NHTSA.
 */
function estimateCapacityByVehicleClass(
  make: string,
  model: string,
  engineDesc: string
): { capacity: number; notes: string; drivetrain: string } {
  const m = model.toLowerCase();
  const mk = make.toLowerCase();

  // Heavy Duty Trucks (2500 / 3500 / F-250 / F-350 / Silverado 2500)
  if (m.includes("2500") || m.includes("3500") || m.includes("f-250") || m.includes("f-350")) {
    return {
      capacity: 18500,
      drivetrain: "4WD / RWD",
      notes: "Heavy-Duty chassis class. Towing capacity ranges between 15,000 and 22,000+ lbs depending on diesel/gas powertrain and axle ratio.",
    };
  }

  // Full-Size Half-Ton Trucks (F-150, Silverado 1500, Sierra 1500, Ram 1500, Tundra, Titan)
  if (
    m.includes("1500") ||
    m.includes("f-150") ||
    m.includes("tundra") ||
    m.includes("titan")
  ) {
    return {
      capacity: 11000,
      drivetrain: "4WD / RWD",
      notes: "Full-size pickup class. Max conventional towing capacity ranges between 8,500 and 14,000 lbs depending on tow package and gearing.",
    };
  }

  // Large Full-Size SUVs (Tahoe, Suburban, Yukon, Expedition, Sequoia, Armada, Escalade, Navigator, Wagoneer)
  if (
    m.includes("tahoe") ||
    m.includes("suburban") ||
    m.includes("yukon") ||
    m.includes("expedition") ||
    m.includes("sequoia") ||
    m.includes("armada") ||
    m.includes("escalade") ||
    m.includes("navigator") ||
    m.includes("wagoneer")
  ) {
    return {
      capacity: 8200,
      drivetrain: "4WD / RWD",
      notes: "Full-size body-on-frame SUV. Towing capacity typically ranges from 7,500 to 9,300 lbs with heavy-duty cooling package.",
    };
  }

  // Midsize Pickups (Tacoma, Ranger, Colorado, Canyon, Frontier, Gladiator)
  if (
    m.includes("tacoma") ||
    m.includes("ranger") ||
    m.includes("colorado") ||
    m.includes("canyon") ||
    m.includes("frontier") ||
    m.includes("gladiator")
  ) {
    return {
      capacity: 6500,
      drivetrain: "4WD / RWD",
      notes: "Midsize pickup class. Factory tow package typically rated from 6,000 to 7,700 lbs.",
    };
  }

  // Midsize 3-Row SUVs & Crossovers (Explorer, Grand Cherokee, Highlander, Pilot, Traverse, Telluride, Palisade, Ascent, Durango, Pathfinder, Atlas)
  if (
    m.includes("explorer") ||
    m.includes("cherokee") ||
    m.includes("highlander") ||
    m.includes("pilot") ||
    m.includes("traverse") ||
    m.includes("telluride") ||
    m.includes("palisade") ||
    m.includes("ascent") ||
    m.includes("durango") ||
    m.includes("pathfinder") ||
    m.includes("atlas") ||
    m.includes("cx-9") ||
    m.includes("acadia")
  ) {
    return {
      capacity: 5000,
      drivetrain: "AWD / 4WD",
      notes: "Mid-size 3-row crossover. Maximum capacity with factory Class III/IV hitch and transmission oil cooler is typically 5,000 lbs.",
    };
  }

  // Minivans (Sienna, Odyssey, Pacifica, Carnival)
  if (
    m.includes("sienna") ||
    m.includes("odyssey") ||
    m.includes("pacifica") ||
    m.includes("carnival")
  ) {
    return {
      capacity: 3500,
      drivetrain: "FWD / AWD",
      notes: "Minivan class. Standard 3,500 lbs rating with auxiliary transmission fluid cooler and trailer brakes.",
    };
  }

  // Compact SUVs (RAV4, CR-V, Forester, Outback, Escape, Equinox, Tucson, Sportage, Rogue)
  if (
    m.includes("rav4") ||
    m.includes("cr-v") ||
    m.includes("forester") ||
    m.includes("outback") ||
    m.includes("escape") ||
    m.includes("equinox") ||
    m.includes("tucson") ||
    m.includes("sportage") ||
    m.includes("rogue") ||
    m.includes("cx-5")
  ) {
    return {
      capacity: 2500,
      drivetrain: "AWD / FWD",
      notes: "Compact crossover class. Capacities range from 1,500 lbs (standard) up to 3,500 lbs (off-road / turbo adventure trims).",
    };
  }

  // Default Passenger Car / Crossover
  return {
    capacity: 2000,
    drivetrain: "FWD / AWD",
    notes: "Passenger vehicle rating. Recommended for light utility trailers, jet skis, or motorcycle haulers under 2,000 lbs.",
  };
}

/**
 * Handles GET requests to the /api/towing endpoint.
 * Fully serverless with embedded catalog + dynamic NHTSA Auto-Enrichment fallback.
 */
export async function GET(req: NextRequest) {
  const blocked = await guardRequest(req, "lookup");
  if (blocked) return blocked;
  const { searchParams } = new URL(req.url);
  const rawYear = searchParams.get("year")?.trim() || "";
  const rawMake = searchParams.get("make")?.trim() || "";
  const rawModel = searchParams.get("model")?.trim() || "";
  const rawTrim = searchParams.get("trimName")?.trim() || "";

  const hasNoParams = !rawYear && !rawMake && !rawModel && !rawTrim;
  const params = {
    Year: /^\d{4}$/.test(rawYear) ? Number(rawYear) : NaN,
    Make: rawMake,
    Model: rawModel,
    TrimName: rawTrim,
  };

  if (!hasNoParams) {
    const parsed = TowingSchema.safeParse(params);
    if (!parsed.success) {
      return NextResponse.json({ error: z.flattenError(parsed.error) }, { status: 400 });
    }
  }

  const filterVehicleTrims = (vehicle: Vehicles, trimName: string): Vehicles => {
    if (!trimName) return vehicle;
    const needle = trimName.toLowerCase();
    const matchedTrims = (vehicle.Trim || []).filter(
      (t) => t.TrimName?.toLowerCase() === needle
    );
    return {
      ...vehicle,
      Trim: matchedTrims.length > 0 ? matchedTrims : vehicle.Trim,
    };
  };

  // 1. Try MongoDB if configured
  try {
    const db = await ConnectDB();
    if (db && process.env.TOWING_URI) {
      if (hasNoParams) {
        const trims = await VehicleModel.find(
          {},
          {
            Year: 1,
            Make: 1,
            Model: 1,
            "Trim.TrimName": 1,
            "Trim.Max Towing Capacity": 1,
            _id: 0,
          }
        ).lean();

        if (trims && trims.length > 0) {
          // Merge with embedded fallback vehicles to ensure complete coverage from 2000 to present
          const seen = new Set(
            trims.map((t: any) => `${t.Year}__${t.Make?.toLowerCase()}__${t.Model?.toLowerCase()}`)
          );
          const merged: Array<{
            Year: number;
            Make: string;
            Model: string;
            Trim: { TrimName: string; "Max Towing Capacity"?: number }[];
          }> = trims.map((t: any) => ({
            Year: t.Year,
            Make: t.Make,
            Model: t.Model,
            Trim: Array.isArray(t.Trim)
              ? t.Trim.map((tr: any) => ({
                  TrimName: tr.TrimName,
                  ...(typeof tr["Max Towing Capacity"] === "number"
                    ? { "Max Towing Capacity": tr["Max Towing Capacity"] }
                    : {}),
                }))
              : [],
          }));

          for (const v of SERVERLESS_VEHICLES) {
            const key = `${v.Year}__${v.Make?.toLowerCase()}__${v.Model?.toLowerCase()}`;
            if (!seen.has(key)) {
              merged.push({
                Year: v.Year,
                Make: v.Make,
                Model: v.Model,
                Trim: v.Trim.map((t) => ({
                  TrimName: t.TrimName,
                  "Max Towing Capacity": t["Max Towing Capacity"],
                })),
              });
              seen.add(key);
            }
          }
          return NextResponse.json(merged);
        }
      } else {
        const query: Record<string, any> = {
          Year: params.Year,
          Make: exactCi(params.Make),
          Model: exactCi(params.Model),
        };
        if (params.TrimName) {
          query["Trim.TrimName"] = exactCi(params.TrimName);
        }

        const vehicles = await VehicleModel.find(query).lean();
        if (vehicles && vehicles.length > 0) {
          const filtered = (vehicles as unknown as Vehicles[]).map((v) =>
            filterVehicleTrims(v, params.TrimName)
          );
          return NextResponse.json(filtered);
        }
      }
    }
  } catch (err) {
    console.warn("MongoDB query skipped or failed, using serverless catalog:", err);
  }

  // 2. Query embedded catalog
  if (hasNoParams) {
    const trimOverview = SERVERLESS_VEHICLES.map((v) => ({
      Year: v.Year,
      Make: v.Make,
      Model: v.Model,
      Trim: v.Trim.map((t) => ({
        TrimName: t.TrimName,
        "Max Towing Capacity": t["Max Towing Capacity"],
      })),
    }));
    return NextResponse.json(trimOverview);
  }

  // Match embedded dataset: prefer exact Year + Make + Model match before substring fallback
  const targetMake = params.Make.toLowerCase();
  const targetModel = params.Model.toLowerCase();
  const exactMatches = SERVERLESS_VEHICLES.filter(
    (v) =>
      v.Year === params.Year &&
      v.Make.toLowerCase() === targetMake &&
      v.Model.toLowerCase() === targetModel
  );
  const matches =
    exactMatches.length > 0
      ? exactMatches
      : SERVERLESS_VEHICLES.filter((v) => {
          const yearMatch = v.Year === params.Year;
          const makeMatch = v.Make.toLowerCase() === targetMake;
          const modelMatch =
            v.Model.toLowerCase().includes(targetModel) ||
            targetModel.includes(v.Model.toLowerCase());
          return yearMatch && makeMatch && modelMatch;
        });

  if (matches.length > 0) {
    const result: Vehicles[] = matches.map((vehicle) =>
      filterVehicleTrims(vehicle, params.TrimName)
    );
    return NextResponse.json(result);
  }

  // 3. Fallback: Local vehicle class safety estimation (clearly flagged as unverified estimate)
  const est = estimateCapacityByVehicleClass(params.Make, params.Model, "");
  const fallbackVehicle: Vehicles = {
    Year: params.Year,
    Make: params.Make,
    Model: params.Model,
    isEstimated: true,
    Trim: [
      {
        TrimName: params.TrimName || "Estimated Class Baseline (Unverified)",
        Engine: "Manufacturer Specification",
        Transmission: "Automatic",
        Drivetrain: est.drivetrain,
        "Max Towing Capacity": est.capacity,
        Notes: `ESTIMATE ONLY (not an OEM catalog record): ${est.notes} Always verify your exact vehicle's owner's manual and door-jamb placard.`,
      },
    ],
  };

  return NextResponse.json([fallbackVehicle]);
}

export async function POST() {
  return NextResponse.json({ message: "Method Not Allowed" }, { status: 405 });
}

export async function PUT() {
  return NextResponse.json({ message: "Method Not Allowed" }, { status: 405 });
}
