import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalogIndex, getPopularStaticParams } from "@/app/lib/data/serverCatalog";
import { filterVehiclesForTrailer } from "@/app/lib/utils/VehicleSlugs";
import Breadcrumbs from "@/app/ui/components/Breadcrumbs";
import JsonLd from "@/app/ui/components/JsonLd";
import ReverseTowFinder from "@/app/ui/components/ReverseTowFinder";
import TowCapacityHeader from "@/app/ui/components/TowCapacityHeader";

export const revalidate = 86400;

function parseWeightParam(raw: string): number | null {
  const cleaned = decodeURIComponent(raw).toLowerCase().replace(/[-_\s]?lbs?$/i, "").replace(/,/g, "");
  if (!/^\d+$/.test(cleaned)) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 500 || num > 38000) return null;
  return num;
}

export async function generateStaticParams() {
  const { capacityTiers } = await getPopularStaticParams();
  return capacityTiers;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lbs: string }>;
}): Promise<Metadata> {
  const { lbs } = await params;
  const weight = parseWeightParam(lbs);
  if (!weight) return { title: "Trailer Weight Not Found · TowWise" };

  const req80 = Math.ceil(weight / 0.8);
  const formatted = weight.toLocaleString();
  const formattedReq = req80.toLocaleString();
  return {
    title: `Vehicles That Can Safely Tow ${formatted} lbs (80% Rule: ≥ ${formattedReq} lbs) · TowWise`,
    description: `Compare verified trucks, SUVs, vans, and EVs capable of towing a ${formatted} lb trailer under TowWise's 80% continuous safety rule (≥ ${formattedReq} lbs rating) or raw max capacity.`,
    alternates: { canonical: `/tow-capacity/${weight}` },
  };
}

export default async function TowCapacityTierPage({
  params,
}: {
  params: Promise<{ lbs: string }>;
}) {
  const { lbs } = await params;
  const weight = parseWeightParam(lbs);
  if (!weight) notFound();

  const index = await getCatalogIndex();
  const initialData = filterVehiclesForTrailer(index.summaries, {
    trailerWeight: weight,
    safetyRule: "80",
    groupBy: "model",
    limit: 25,
  });

  const req80 = initialData.requiredCapacityLbs;
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `What towing capacity do I need to safely tow a ${weight.toLocaleString()} lb trailer?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `Under the industry-standard 80% continuous towing safety rule, a ${weight.toLocaleString()} lb loaded trailer should be paired with a vehicle rated for at least ${req80.toLocaleString()} lbs of towing capacity to preserve braking, cooling, and highway grade margins.`,
        },
      },
      {
        "@type": "Question",
        name: `What hitch class and tongue weight apply to a ${weight.toLocaleString()} lb trailer?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `A ${weight.toLocaleString()} lb conventional trailer typically produces ${Math.round(weight * 0.1).toLocaleString()}–${Math.round(weight * 0.15).toLocaleString()} lbs of tongue weight (10%–15%), which counts directly against your vehicle's door-jamb payload capacity.`,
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
          { label: "Tow Finder", href: "/tow-capacity" },
          { label: `${weight.toLocaleString()} lbs`, href: `/tow-capacity/${weight}` },
        ]}
      />
      <TowCapacityHeader
        mode="tier"
        trailerWeight={weight}
        requiredCapacityLbs={req80}
        totalMatches={initialData.totalMatches}
      />
      <ReverseTowFinder initialData={initialData} syncRouteOnWeightChange />
    </main>
  );
}
