import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getModelHubData, getPopularStaticParams } from "@/app/lib/data/serverCatalog";
import { makePagePath, modelPagePath } from "@/app/lib/utils/VehicleSlugs";
import Breadcrumbs from "@/app/ui/components/Breadcrumbs";
import JsonLd from "@/app/ui/components/JsonLd";
import ModelHubClient from "@/app/ui/components/ModelHubClient";

export const revalidate = 86400;

export async function generateStaticParams() {
  const { models } = await getPopularStaticParams();
  return models;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ make: string; model: string }>;
}): Promise<Metadata> {
  const { make, model } = await params;
  const hub = await getModelHubData(make, model);
  if (!hub) return { title: "Vehicle Model Not Found · TowWise" };

  const { modelRef } = hub;
  const minY = modelRef.years[modelRef.years.length - 1];
  const maxY = modelRef.years[0];
  return {
    title: `${modelRef.make} ${modelRef.model} Towing Capacity by Year (${minY}–${maxY}) · TowWise`,
    description: `Compare ${modelRef.make} ${modelRef.model} towing capacities across ${modelRef.years.length} model years (${minY}–${maxY}), rated from ${modelRef.minCapacity.toLocaleString()} to ${modelRef.maxCapacity.toLocaleString()} lbs with TowWise's 80% safety calculator.`,
    alternates: { canonical: modelPagePath(modelRef.make, modelRef.model) },
  };
}

export default async function ModelHubPage({
  params,
}: {
  params: Promise<{ make: string; model: string }>;
}) {
  const { make, model } = await params;
  const hub = await getModelHubData(make, model);
  if (!hub) notFound();

  const { modelRef, progression, relatedComparisons } = hub;
  const minYear = modelRef.years[modelRef.years.length - 1];
  const maxYear = modelRef.years[0];

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `What is the maximum towing capacity of the ${modelRef.make} ${modelRef.model}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `Across model years ${minYear}–${maxYear}, the ${modelRef.make} ${modelRef.model} is rated between ${modelRef.minCapacity.toLocaleString()} lbs and ${modelRef.maxCapacity.toLocaleString()} lbs depending on powertrain, drivetrain, axle ratio, and factory tow package.`,
        },
      },
      {
        "@type": "Question",
        name: `What is the safe 80% continuous towing limit for a ${modelRef.make} ${modelRef.model}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `Applying TowWise's 80% continuous towing safety rule to the peak ${modelRef.maxCapacity.toLocaleString()} lb rating yields a recommended continuous limit of ${Math.round(modelRef.maxCapacity * 0.8).toLocaleString()} lbs, preserving braking, cooling, and door-jamb payload margins.`,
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
          { label: modelRef.make, href: makePagePath(modelRef.make) },
          { label: modelRef.model, href: modelPagePath(modelRef.make, modelRef.model) },
        ]}
      />
      <ModelHubClient
        make={modelRef.make}
        model={modelRef.model}
        minYear={minYear}
        maxYear={maxYear}
        minCapacity={modelRef.minCapacity}
        maxCapacity={modelRef.maxCapacity}
        progression={progression}
        relatedComparisons={relatedComparisons}
      />
    </main>
  );
}
