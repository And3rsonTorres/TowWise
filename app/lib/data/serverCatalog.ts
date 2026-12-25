/**
 * Server-side catalog access & cached O(1) slug index for TowWise programmatic SEO,
 * Reverse Trailer-to-Vehicle Finder, dynamic sitemap, and Shareable Comparisons.
 *
 * Uses React.cache() for per-request deduplication plus a short-lived server TTL cache
 * across requests, gracefully falling back to SERVERLESS_VEHICLES when TOWING_URI is unset.
 */
import { cache } from "react";
import ConnectDB from "@/app/lib/mongo";
import VehicleModel from "@/app/models/Towing";
import { SERVERLESS_VEHICLES } from "@/app/lib/data/vehicleData";
import type { VehicleBodyStyle, Vehicles } from "@/app/lib/Types";
import { exactCi } from "@/app/lib/utils/guard";
import {
  buildVehicleSummary,
  parseCompareSlug,
  POPULAR_CAPACITY_TIERS,
  POPULAR_COMPARISONS,
  POPULAR_MAKES,
  toSlug,
  type TowTypeKey,
  type VehicleSummary,
} from "@/app/lib/utils/VehicleSlugs";

export interface CatalogModelRef {
  make: string;
  model: string;
  makeSlug: string;
  modelSlug: string;
  bodyStyle: VehicleBodyStyle;
  isEv: boolean;
  years: number[];
  minCapacity: number;
  maxCapacity: number;
  conventionalMax: number;
  fifthWheelMax: number;
  gooseneckMax: number;
  totalTrims: number;
  towTypes: TowTypeKey[];
}

export interface CatalogMakeRef {
  make: string;
  makeSlug: string;
  modelCount: number;
  vehicleYearCount: number;
  minYear: number;
  maxYear: number;
  maxCapacity: number;
  models: CatalogModelRef[];
}

export interface CatalogIndex {
  generatedAt: number;
  source: "atlas+offline" | "offline";
  summaries: VehicleSummary[];
  makes: CatalogMakeRef[];
  makeBySlug: Map<string, CatalogMakeRef>;
  modelBySlug: Map<string, CatalogModelRef>;
  modelByCompareKey: Map<string, CatalogModelRef>;
  summaryByKey: Map<string, VehicleSummary>;
}

const INDEX_TTL_MS = 15 * 60 * 1000;
let cachedIndex: CatalogIndex | null = null;
let inflightIndex: Promise<CatalogIndex> | null = null;

async function buildCatalogIndex(): Promise<CatalogIndex> {
  const byKey = new Map<string, Vehicles>();
  let usedAtlas = false;

  if (process.env.TOWING_URI) {
    try {
      const db = await ConnectDB();
      if (db) {
        const docs = (await VehicleModel.find(
          {},
          {
            Year: 1,
            Make: 1,
            Model: 1,
            "Trim.TrimName": 1,
            "Trim.Engine": 1,
            "Trim.Drivetrain": 1,
            "Trim.Max Towing Capacity": 1,
            "Trim.TowType": 1,
            "Trim.AxleRatio": 1,
            "Trim.Notes": 1,
            _id: 0,
          }
        ).lean()) as unknown as Vehicles[];

        if (Array.isArray(docs) && docs.length > 0) {
          usedAtlas = true;
          for (const d of docs) {
            if (!d?.Year || !d?.Make || !d?.Model) continue;
            const key = `${d.Year}__${toSlug(d.Make)}__${toSlug(d.Model)}`;
            byKey.set(key, d);
          }
        }
      }
    } catch (err) {
      console.warn("[serverCatalog] MongoDB unavailable; using bundled offline catalog:", err);
    }
  }

  for (const v of SERVERLESS_VEHICLES) {
    const key = `${v.Year}__${toSlug(v.Make)}__${toSlug(v.Model)}`;
    if (!byKey.has(key)) {
      byKey.set(key, v);
    }
  }

  const summaries: VehicleSummary[] = [];
  const summaryByKey = new Map<string, VehicleSummary>();
  const modelMap = new Map<string, CatalogModelRef>();

  for (const v of byKey.values()) {
    const summary = buildVehicleSummary(v);
    if (summary.maxCapacity <= 0) continue;

    summaries.push(summary);
    const sKey = `${summary.makeSlug}/${summary.modelSlug}/${summary.year}`;
    summaryByKey.set(sKey, summary);

    const mKey = `${summary.makeSlug}/${summary.modelSlug}`;
    const existing = modelMap.get(mKey);
    if (!existing) {
      modelMap.set(mKey, {
        make: summary.make,
        model: summary.model,
        makeSlug: summary.makeSlug,
        modelSlug: summary.modelSlug,
        bodyStyle: summary.bodyStyle,
        isEv: summary.isEv,
        years: [summary.year],
        minCapacity: summary.minCapacity,
        maxCapacity: summary.maxCapacity,
        conventionalMax: summary.conventionalMax,
        fifthWheelMax: summary.fifthWheelMax,
        gooseneckMax: summary.gooseneckMax,
        totalTrims: summary.trimCount,
        towTypes: [...summary.towTypes],
      });
    } else {
      existing.years.push(summary.year);
      if (summary.minCapacity < existing.minCapacity) existing.minCapacity = summary.minCapacity;
      if (summary.maxCapacity > existing.maxCapacity) existing.maxCapacity = summary.maxCapacity;
      if (summary.conventionalMax > existing.conventionalMax) existing.conventionalMax = summary.conventionalMax;
      if (summary.fifthWheelMax > existing.fifthWheelMax) existing.fifthWheelMax = summary.fifthWheelMax;
      if (summary.gooseneckMax > existing.gooseneckMax) existing.gooseneckMax = summary.gooseneckMax;
      existing.totalTrims += summary.trimCount;
      if (summary.isEv) existing.isEv = true;
      for (const tt of summary.towTypes) {
        if (!existing.towTypes.includes(tt)) existing.towTypes.push(tt);
      }
    }
  }

  const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
  const makeBySlug = new Map<string, CatalogMakeRef>();
  const modelBySlug = new Map<string, CatalogModelRef>();
  const modelByCompareKey = new Map<string, CatalogModelRef>();

  for (const [mKey, modelRef] of modelMap.entries()) {
    modelRef.years.sort((a, b) => b - a);
    modelBySlug.set(mKey, modelRef);
    modelByCompareKey.set(`${modelRef.makeSlug}-${modelRef.modelSlug}`, modelRef);

    const mk = makeBySlug.get(modelRef.makeSlug);
    const minY = modelRef.years[modelRef.years.length - 1];
    const maxY = modelRef.years[0];
    if (!mk) {
      makeBySlug.set(modelRef.makeSlug, {
        make: modelRef.make,
        makeSlug: modelRef.makeSlug,
        modelCount: 1,
        vehicleYearCount: modelRef.years.length,
        minYear: minY,
        maxYear: maxY,
        maxCapacity: modelRef.maxCapacity,
        models: [modelRef],
      });
    } else {
      mk.modelCount += 1;
      mk.vehicleYearCount += modelRef.years.length;
      if (minY < mk.minYear) mk.minYear = minY;
      if (maxY > mk.maxYear) mk.maxYear = maxY;
      if (modelRef.maxCapacity > mk.maxCapacity) mk.maxCapacity = modelRef.maxCapacity;
      mk.models.push(modelRef);
    }
  }

  const makes = Array.from(makeBySlug.values()).sort((a, b) => collator.compare(a.make, b.make));
  for (const mk of makes) {
    mk.models.sort((a, b) => b.maxCapacity - a.maxCapacity || collator.compare(a.model, b.model));
  }

  summaries.sort((a, b) => b.year - a.year || collator.compare(a.make, b.make) || collator.compare(a.model, b.model));

  return {
    generatedAt: Date.now(),
    source: usedAtlas ? "atlas+offline" : "offline",
    summaries,
    makes,
    makeBySlug,
    modelBySlug,
    modelByCompareKey,
    summaryByKey,
  };
}

/** Cached catalog index (per-request React.cache + 15-minute cross-request TTL). */
export const getCatalogIndex = cache(async (): Promise<CatalogIndex> => {
  const now = Date.now();
  if (cachedIndex && now - cachedIndex.generatedAt < INDEX_TTL_MS) {
    return cachedIndex;
  }
  if (!inflightIndex) {
    inflightIndex = buildCatalogIndex()
      .then((idx) => {
        cachedIndex = idx;
        return idx;
      })
      .finally(() => {
        inflightIndex = null;
      });
  }
  return inflightIndex;
});

/** Resolves a verified full Vehicle document (all trims) for `/vehicles/[make]/[model]/[year]`. */
export const getVehicleBySlugs = cache(
  async (makeSlug: string, modelSlug: string, year: number): Promise<{ vehicle: Vehicles; modelRef: CatalogModelRef } | null> => {
    if (!Number.isInteger(year) || year < 1990 || year > 2040) return null;
    const index = await getCatalogIndex();
    const cleanMakeSlug = toSlug(makeSlug);
    const cleanModelSlug = toSlug(modelSlug);
    const modelRef = index.modelBySlug.get(`${cleanMakeSlug}/${cleanModelSlug}`);
    if (!modelRef || !modelRef.years.includes(year)) return null;

    if (process.env.TOWING_URI) {
      try {
        const db = await ConnectDB();
        if (db) {
          const doc = (await VehicleModel.findOne(
            {
              Year: year,
              Make: exactCi(modelRef.make),
              Model: exactCi(modelRef.model),
            },
            { _id: 0, "Trim._id": 0 }
          ).lean()) as unknown as Vehicles | null;
          if (doc && Array.isArray(doc.Trim) && doc.Trim.length > 0) {
            return { vehicle: doc, modelRef };
          }
        }
      } catch (err) {
        console.warn("[serverCatalog] MongoDB lookup failed, checking offline fallback:", err);
      }
    }

    const offline = SERVERLESS_VEHICLES.find(
      (v) =>
        v.Year === year &&
        toSlug(v.Make) === cleanMakeSlug &&
        toSlug(v.Model) === cleanModelSlug
    );
    if (!offline) return null;
    return { vehicle: offline, modelRef };
  }
);

export interface ModelYearProgressionPoint {
  year: number;
  minCapacity: number;
  maxCapacity: number;
  conventionalMax: number;
  fifthWheelMax: number;
  gooseneckMax: number;
  trimCount: number;
}

export const getModelHubData = cache(
  async (makeSlug: string, modelSlug: string): Promise<{
    makeRef: CatalogMakeRef;
    modelRef: CatalogModelRef;
    progression: ModelYearProgressionPoint[];
    relatedComparisons: typeof POPULAR_COMPARISONS;
  } | null> => {
    const index = await getCatalogIndex();
    const cleanMake = toSlug(makeSlug);
    const cleanModel = toSlug(modelSlug);
    const makeRef = index.makeBySlug.get(cleanMake);
    const modelRef = index.modelBySlug.get(`${cleanMake}/${cleanModel}`);
    if (!makeRef || !modelRef) return null;

    const progression: ModelYearProgressionPoint[] = modelRef.years
      .map((yr) => {
        const s = index.summaryByKey.get(`${cleanMake}/${cleanModel}/${yr}`);
        if (!s) return null;
        return {
          year: yr,
          minCapacity: s.minCapacity,
          maxCapacity: s.maxCapacity,
          conventionalMax: s.conventionalMax,
          fifthWheelMax: s.fifthWheelMax,
          gooseneckMax: s.gooseneckMax,
          trimCount: s.trimCount,
        };
      })
      .filter((x): x is ModelYearProgressionPoint => x !== null);

    const relatedComparisons = POPULAR_COMPARISONS.filter((c) =>
      c.items.some((item) => toSlug(item.make) === cleanMake && toSlug(item.model) === cleanModel)
    );

    return { makeRef, modelRef, progression, relatedComparisons };
  }
);

export interface ResolvedCompareColumn {
  modelRef: CatalogModelRef;
  selectedYear: number;
  vehicle: Vehicles;
  progression: ModelYearProgressionPoint[];
}

/** Resolves 1..3 vehicles from `/compare/[slug]` with full trim specs and multi-year history in parallel. */
export const resolveCompareSlugData = cache(async (slug: string): Promise<ResolvedCompareColumn[]> => {
  const parts = parseCompareSlug(slug);
  if (!parts.length) return [];
  const index = await getCatalogIndex();

  const resolved = await Promise.all(
    parts.map(async (part): Promise<ResolvedCompareColumn | null> => {
      const modelRef = index.modelByCompareKey.get(part.makeModelSlug);
      if (!modelRef) return null;
      const targetYear =
        part.year && modelRef.years.includes(part.year) ? part.year : modelRef.years[0];
      const [vehResult, hubResult] = await Promise.all([
        getVehicleBySlugs(modelRef.makeSlug, modelRef.modelSlug, targetYear),
        getModelHubData(modelRef.makeSlug, modelRef.modelSlug),
      ]);
      if (!vehResult) return null;
      return {
        modelRef,
        selectedYear: targetYear,
        vehicle: vehResult.vehicle,
        progression: hubResult?.progression || [],
      };
    })
  );

  return resolved.filter((item): item is ResolvedCompareColumn => item !== null);
});

/** Bounded high-traffic static params for Hybrid SSG + on-demand ISR. */
export async function getPopularStaticParams() {
  const index = await getCatalogIndex();
  const topMakeSlugs = POPULAR_MAKES.map((m) => toSlug(m)).filter((s) => index.makeBySlug.has(s));

  const topModels: { make: string; model: string }[] = [];
  const topVehicleYears: { make: string; model: string; year: string }[] = [];

  for (const mkSlug of topMakeSlugs) {
    const mk = index.makeBySlug.get(mkSlug);
    if (!mk) continue;
    for (const mdl of mk.models.slice(0, 6)) {
      topModels.push({ make: mkSlug, model: mdl.modelSlug });
      for (const yr of mdl.years.slice(0, 2)) {
        topVehicleYears.push({ make: mkSlug, model: mdl.modelSlug, year: String(yr) });
      }
    }
  }

  return {
    makes: topMakeSlugs.map((make) => ({ make })),
    models: topModels,
    vehicleYears: topVehicleYears,
    capacityTiers: POPULAR_CAPACITY_TIERS.map((lbs) => ({ lbs: String(lbs) })),
    compareSlugs: POPULAR_COMPARISONS.map((c) => ({ slug: c.slug })),
  };
}
