/**
 * GET /api/towing/search
 * Safety-first reverse trailer-to-vehicle lookup API.
 * Defaults to TowWise's 80% safe towing margin (e.g., 6,000 lb trailer -> >= 7,500 lb rating)
 * with optional Raw 100% Max mode, tow-type, body-style, drivetrain, year-range, and make filters.
 */
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { guardRequest } from "@/app/lib/utils/guard";
import { ReverseSearchSchema } from "@/app/lib/utils/Validations";
import { getCatalogIndex } from "@/app/lib/data/serverCatalog";
import { filterVehiclesForTrailer } from "@/app/lib/utils/VehicleSlugs";

export async function GET(req: NextRequest) {
  const blocked = await guardRequest(req, "lookup");
  if (blocked) return blocked;

  const { searchParams } = new URL(req.url);
  const rawInput: Record<string, string | undefined> = {
    trailerWeight: searchParams.get("trailerWeight") ?? searchParams.get("weight") ?? undefined,
    safetyRule: searchParams.get("safetyRule") ?? undefined,
    towType: searchParams.get("towType") ?? undefined,
    bodyStyle: searchParams.get("bodyStyle") ?? undefined,
    drivetrain: searchParams.get("drivetrain")?.toUpperCase() === "ALL" ? "all" : (searchParams.get("drivetrain")?.toUpperCase() || undefined),
    make: searchParams.get("make")?.trim() || undefined,
    minYear: searchParams.get("minYear") || undefined,
    maxYear: searchParams.get("maxYear") || undefined,
    sort: searchParams.get("sort") || undefined,
    groupBy: searchParams.get("groupBy") || undefined,
    page: searchParams.get("page") || undefined,
    limit: searchParams.get("limit") || undefined,
  };

  // Preserve lowercase "all" for drivetrain if explicitly sent
  if (searchParams.get("drivetrain")?.toLowerCase() === "all") {
    rawInput.drivetrain = "all";
  }

  const parsed = ReverseSearchSchema.safeParse(rawInput);
  if (!parsed.success) {
    return NextResponse.json({ error: z.flattenError(parsed.error) }, { status: 400 });
  }

  const criteria = parsed.data;
  if (criteria.minYear && criteria.maxYear && criteria.minYear > criteria.maxYear) {
    return NextResponse.json(
      { error: { formErrors: ["minYear cannot be greater than maxYear"], fieldErrors: {} } },
      { status: 400 }
    );
  }

  const index = await getCatalogIndex();
  const payload = filterVehiclesForTrailer(index.summaries, criteria);

  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}

export async function POST() {
  return NextResponse.json({ message: "Method Not Allowed" }, { status: 405 });
}
