import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getModelHubData, getPopularStaticParams, getVehicleBySlugs } from "@/app/lib/data/serverCatalog";
import { makePagePath, modelPagePath, vehiclePagePath } from "@/app/lib/utils/VehicleSlugs";
import { getHitchClass } from "@/app/lib/utils/TowCalculations";
import Breadcrumbs from "@/app/ui/components/Breadcrumbs";
import JsonLd from "@/app/ui/components/JsonLd";
import Loading from "@/app/ui/components/Loading";
import VehicleDetailClient from "@/app/ui/components/VehicleDetailClient";

export const revalidate = 86400;

export async function generateStaticParams() {
  const { vehicleYears } = await getPopularStaticParams();
  return vehicleYears;
}

function getCapacityRange(trims: { "Max Towing Capacity"?: number }[]) {
  let min = Infinity;
  let max = 0;
  for (const t of trims) {
    const c = Number(t["Max Towing Capacity"]) || 0;
    if (c > 0) {
      if (c < min) min = c;
      if (c > max) max = c;
    }
  }
  return { min: min === Infinity ? 0 : min, max };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ make: string; model: string; year: string }>;
}): Promise<Metadata> {
  const { make, model, year } = await params;
  const yrNum = /^\d{4}$/.test(year) ? Number(year) : NaN;
  if (!Number.isInteger(yrNum)) return { title: "Vehicle Not Found · TowWise" };

  const found = await getVehicleBySlugs(make, model, yrNum);
  if (!found) return { title: "Vehicle Not Found · TowWise" };

  const { vehicle } = found;
  const { min, max } = getCapacityRange(vehicle.Trim);
  const rangeLabel = min !== max ? `${min.toLocaleString()}–${max.toLocaleString()} lbs` : `${max.toLocaleString()} lbs`;
  const title = `${vehicle.Year} ${vehicle.Make} ${vehicle.Model} Towing Capacity (${rangeLabel}) & Safety Calculator · TowWise`;
  const description = `Official ${vehicle.Year} ${vehicle.Make} ${vehicle.Model} towing capacity (${rangeLabel}), 80% safe continuous limit (${Math.round(max * 0.8).toLocaleString()} lbs), hitch class, tongue weight, payload calculator, and WDH simulator.`;

  return {
    title,
    description,
    alternates: { canonical: vehiclePagePath(vehicle.Make, vehicle.Model, vehicle.Year) },
    openGraph: { title, description },
  };
}

export default async function VehicleYearDetailPage({
  params,
}: {
  params: Promise<{ make: string; model: string; year: string }>;
}) {
  const { make, model, year } = await params;
  const yrNum = /^\d{4}$/.test(year) ? Number(year) : NaN;
  if (!Number.isInteger(yrNum)) notFound();

  const [found, hub] = await Promise.all([
    getVehicleBySlugs(make, model, yrNum),
    getModelHubData(make, model),
  ]);
  if (!found) notFound();

  const { vehicle, modelRef } = found;
  const { min, max } = getCapacityRange(vehicle.Trim);
  const safe80 = Math.round(max * 0.8);
  const hitch = getHitchClass(max);
  const rangeLabel = min !== max ? `${min.toLocaleString()}–${max.toLocaleString()} lbs` : `${max.toLocaleString()} lbs`;

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `How much can a ${vehicle.Year} ${vehicle.Make} ${vehicle.Model} tow?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `The ${vehicle.Year} ${vehicle.Make} ${vehicle.Model} is rated to tow ${rangeLabel} across ${vehicle.Trim.length} recorded trim and axle configurations from Extended NHTSA vPIC & OEM Specification Analysis.`,
        },
      },
      {
        "@type": "Question",
        name: `What is the safe 80% continuous towing limit for a ${vehicle.Year} ${vehicle.Make} ${vehicle.Model}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `Using TowWise's 80% continuous towing safety rule, the recommended ceiling for the peak ${max.toLocaleString()} lb rating is ${safe80.toLocaleString()} lbs, paired with a ${hitch.hitchClass} (${hitch.receiverSize}) hitch and 10%–15% tongue weight verified against door-jamb payload.`,
        },
      },
    ],
  };

  return (
    <main className="max-w-6xl w-full mx-auto px-3 sm:px-4 py-6 sm:py-8 flex-1 space-y-6">
      <JsonLd data={faqJsonLd} />
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Vehicles", href: "/vehicles" },
          { label: vehicle.Make, href: makePagePath(vehicle.Make) },
          { label: vehicle.Model, href: modelPagePath(vehicle.Make, vehicle.Model) },
          { label: String(vehicle.Year), href: vehiclePagePath(vehicle.Make, vehicle.Model, vehicle.Year) },
        ]}
      />
      <Suspense
        fallback={
          <div className="min-h-[320px] rounded-2xl bg-surface border border-edge flex items-center justify-center">
            <Loading label={`Loading ${vehicle.Year} ${vehicle.Make} ${vehicle.Model} towing specifications…`} />
          </div>
        }
      >
        <VehicleDetailClient
          vehicle={vehicle}
          availableYears={modelRef.years}
          relatedComparisons={hub?.relatedComparisons || []}
        />
      </Suspense>
    </main>
  );
}
