import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getCatalogIndex,
  getPopularStaticParams,
  resolveCompareSlugData,
} from "@/app/lib/data/serverCatalog";
import { comparePagePath } from "@/app/lib/utils/VehicleSlugs";
import Breadcrumbs from "@/app/ui/components/Breadcrumbs";
import JsonLd from "@/app/ui/components/JsonLd";
import CompareWorkspace from "@/app/ui/components/CompareWorkspace";

export const revalidate = 86400;

export async function generateStaticParams() {
  const { compareSlugs } = await getPopularStaticParams();
  return compareSlugs;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cols = await resolveCompareSlugData(slug);
  if (cols.length < 1) return { title: "Comparison Not Found · TowWise" };

  const label = cols.map((c) => `${c.modelRef.make} ${c.modelRef.model}`).join(" vs ");
  const summaryParts = cols.map(
    (c) => `${c.selectedYear} ${c.modelRef.make} ${c.modelRef.model} (up to ${c.modelRef.maxCapacity.toLocaleString()} lbs)`
  );
  const title = `${label} Towing Capacity Comparison · TowWise`;
  const description = `Side-by-side towing comparison of ${summaryParts.join(" vs ")} with 80% safe continuous towing limits, payload headroom, hitch classes, and live trailer-weight testing.`;

  return {
    title,
    description,
    alternates: { canonical: comparePagePath(cols.map((c) => ({ make: c.modelRef.make, model: c.modelRef.model }))) },
    openGraph: { title, description },
  };
}

export default async function CompareSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [cols, index] = await Promise.all([
    resolveCompareSlugData(slug),
    getCatalogIndex(),
  ]);
  if (cols.length < 1) notFound();

  const label = cols.map((c) => `${c.modelRef.make} ${c.modelRef.model}`).join(" vs ");
  const sortedByCap = cols.toSorted((a, b) => b.modelRef.maxCapacity - a.modelRef.maxCapacity);
  const top = sortedByCap[0];

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `Which can tow more: ${label}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `Across recorded specifications, the ${top.modelRef.make} ${top.modelRef.model} leads this matchup with up to ${top.modelRef.maxCapacity.toLocaleString()} lbs max towing capacity (${Math.round(top.modelRef.maxCapacity * 0.8).toLocaleString()} lbs under TowWise's 80% continuous safety rule).`,
        },
      },
    ],
  };

  const pickerMakes = index.makes.map((mk) => ({
    make: mk.make,
    models: mk.models.map((m) => m.model),
  }));

  return (
    <main className="max-w-6xl w-full mx-auto px-3 sm:px-4 py-6 sm:py-8 flex-1 space-y-6">
      <JsonLd data={faqJsonLd} />
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Compare", href: "/compare" },
          { label: label, href: `/compare/${slug}` },
        ]}
      />
      <CompareWorkspace initialColumns={cols} pickerMakes={pickerMakes} />
    </main>
  );
}
