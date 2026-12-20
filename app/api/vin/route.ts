import { NextRequest, NextResponse } from "next/server";
import { SERVERLESS_VEHICLES } from "@/app/lib/data/vehicleData";
import { decodeVinLocally, LocalDecodedVin, VALID_VIN_REGEX } from "@/app/lib/nhtsa/localVpicDatabase";
import { Vehicles } from "@/app/lib/Types";
import { ConnectTowingDB } from "@/app/lib/mongo/index";
import VehicleModel from "@/app/models/Towing";
import { exactCi, guardRequest } from "@/app/lib/utils/guard";

/**
 * Handles GET requests to /api/vin.
 * 100% OFFLINE NHTSA vPIC Architecture:
 * - Strictly validates 17-char alphanumeric ISO 3779 VIN format (excluding I, O, Q).
 * - Decodes using the self-hosted local NHTSA vPIC engine with zero external calls.
 * - Cross-references MongoDB Towing/capacities and embedded catalog ONLY when
 *   WMI + Model are verified and Year matches exactly (never silently maps across decades).
 */
export async function GET(req: NextRequest) {
  const blocked = await guardRequest(req, "lookup");
  if (blocked) return blocked;
  const { searchParams } = new URL(req.url);
  const vin = searchParams.get("vin")?.trim().toUpperCase();

  if (!vin) {
    return NextResponse.json({ error: "VIN query parameter is required" }, { status: 400 });
  }

  // Strict ISO 3779 VIN validation: exactly 17 alphanumeric characters, excluding I, O, Q
  if (!VALID_VIN_REGEX.test(vin)) {
    return NextResponse.json(
      { error: "Invalid VIN: Must be exactly 17 alphanumeric characters (excluding letters I, O, and Q)." },
      { status: 400 }
    );
  }

  // 1. 100% offline local vPIC decode
  const finalDecoded: LocalDecodedVin | null = decodeVinLocally(vin);
  if (!finalDecoded) {
    return NextResponse.json(
      { error: "Invalid VIN: Could not parse VIN characters." },
      { status: 400 }
    );
  }

  // Only attempt vehicle towing lookup when both WMI and Model were genuinely identified
  let matchedVehicle: Vehicles | null = null;

  if (finalDecoded.wmiMatched && finalDecoded.modelMatched) {
    // 2. Cross-reference against MongoDB Towing/capacities collection first (exact Year + Make + Model)
    try {
      const db = await ConnectTowingDB();
      if (db && process.env.TOWING_URI) {
        const dbMatch = await VehicleModel.findOne({
          Year: finalDecoded.year,
          Make: exactCi(finalDecoded.make),
          Model: exactCi(finalDecoded.model),
        }).lean();

        if (dbMatch) {
          matchedVehicle = dbMatch as unknown as Vehicles;
        }
      }
    } catch (dbErr: any) {
      console.warn("MongoDB capacity lookup failed, using embedded catalog:", dbErr?.message || dbErr);
    }

    // 3. Fallback to embedded vehicle dataset — exact Year + Make + Model match only (never cross-decade)
    if (!matchedVehicle) {
      const targetMake = finalDecoded.make.toLowerCase();
      const targetModel = finalDecoded.model.toLowerCase();

      const exactMatch = SERVERLESS_VEHICLES.find(
        (v) =>
          v.Year === finalDecoded.year &&
          v.Make.toLowerCase() === targetMake &&
          v.Model.toLowerCase() === targetModel
      );

      if (exactMatch) {
        matchedVehicle = exactMatch;
      }
    }
  }

  return NextResponse.json({
    vin,
    decoded: finalDecoded,
    matchedVehicle,
  });
}
