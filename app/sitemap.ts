import type { MetadataRoute } from "next";
import { getCatalogIndex } from "@/app/lib/data/serverCatalog";
import {
  comparePagePath,
  makePagePath,
  modelPagePath,
  POPULAR_CAPACITY_TIERS,
  POPULAR_COMPARISONS,
  towCapacityPath,
  vehiclePagePath,
} from "@/app/lib/utils/VehicleSlugs";

export const revalidate = 86400;

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://tow-wise.vercel.app").replace(/\/+$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const index = await getCatalogIndex();

  const entries: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: `${SITE_URL}/vehicles`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/tow-capacity`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/compare`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/guides`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
  ];

  // Reverse capacity tier landing pages
  for (const lbs of POPULAR_CAPACITY_TIERS) {
    entries.push({
      url: `${SITE_URL}${towCapacityPath(lbs)}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    });
  }

  // Curated popular head-to-head comparisons
  for (const cmp of POPULAR_COMPARISONS) {
    entries.push({
      url: `${SITE_URL}${comparePagePath(cmp.items)}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  // Automaker & Model hubs + individual Model-Year pages
  for (const mk of index.makes) {
    entries.push({
      url: `${SITE_URL}${makePagePath(mk.make)}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    });
    for (const mdl of mk.models) {
      entries.push({
        url: `${SITE_URL}${modelPagePath(mk.make, mdl.model)}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.75,
      });
      for (const yr of mdl.years) {
        entries.push({
          url: `${SITE_URL}${vehiclePagePath(mk.make, mdl.model, yr)}`,
          lastModified: now,
          changeFrequency: yr >= 2024 ? "weekly" : "monthly",
          priority: yr >= 2024 ? 0.8 : 0.65,
        });
      }
    }
  }

  return entries;
}
