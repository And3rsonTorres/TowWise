import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalogIndex, getPopularStaticParams } from "@/app/lib/data/serverCatalog";
import { makePagePath, toSlug } from "@/app/lib/utils/VehicleSlugs";
import Breadcrumbs from "@/app/ui/components/Breadcrumbs";
import MakeHubClient, { type MakeModelCard } from "@/app/ui/components/MakeHubClient";

export const revalidate = 86400;

export async function generateStaticParams() {
  const { makes } = await getPopularStaticParams();
  return makes;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ make: string }>;
}): Promise<Metadata> {
  const { make } = await params;
  const index = await getCatalogIndex();
  const makeRef = index.makeBySlug.get(toSlug(make));
  if (!makeRef) return { title: "Make Not Found · TowWise" };

  return {
    title: `${makeRef.make} Towing Capacity Guide (${makeRef.minYear}–${makeRef.maxYear}) · TowWise`,
    description: `Compare towing capacities, 80% continuous safety limits, and hitch specs across ${makeRef.modelCount} ${makeRef.make} models (${makeRef.minYear}–${makeRef.maxYear}), rated up to ${makeRef.maxCapacity.toLocaleString()} lbs.`,
    alternates: { canonical: makePagePath(makeRef.make) },
  };
}

export default async function MakeHubPage({
  params,
}: {
  params: Promise<{ make: string }>;
}) {
  const { make } = await params;
  const index = await getCatalogIndex();
  const makeRef = index.makeBySlug.get(toSlug(make));
  if (!makeRef) notFound();

  const models: MakeModelCard[] = makeRef.models.map((m) => ({
    make: makeRef.make,
    model: m.model,
    modelSlug: m.modelSlug,
    bodyStyle: m.bodyStyle,
    isEv: m.isEv,
    minYear: m.years[m.years.length - 1],
    maxYear: m.years[0],
    yearsCount: m.years.length,
    minCapacity: m.minCapacity,
    maxCapacity: m.maxCapacity,
    totalTrims: m.totalTrims,
  }));

  return (
    <main className="max-w-6xl w-full mx-auto px-3 sm:px-4 py-6 sm:py-8 flex-1 space-y-6">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Vehicles", href: "/vehicles" },
          { label: makeRef.make, href: makePagePath(makeRef.make) },
        ]}
      />
      <MakeHubClient
        make={makeRef.make}
        minYear={makeRef.minYear}
        maxYear={makeRef.maxYear}
        models={models}
      />
    </main>
  );
}
