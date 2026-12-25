import type { Metadata } from "next";
import { getCatalogIndex } from "@/app/lib/data/serverCatalog";
import Breadcrumbs from "@/app/ui/components/Breadcrumbs";
import CompareHubClient, { type ComparePickerMake } from "@/app/ui/components/CompareHubClient";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Compare Vehicle Towing Capacities Side-by-Side · TowWise",
  description:
    "Compare 2 or 3 trucks, SUVs, or EVs side-by-side with TowWise's live 80% trailer-weight pass/fail simulator, payload estimates, hitch class matching, and multi-year history.",
  alternates: { canonical: "/compare" },
};

export default async function CompareHubPage() {
  const index = await getCatalogIndex();
  const pickerMakes: ComparePickerMake[] = index.makes.map((mk) => ({
    make: mk.make,
    models: mk.models.map((m) => m.model),
  }));

  return (
    <main className="max-w-6xl w-full mx-auto px-3 sm:px-4 py-6 sm:py-8 flex-1 space-y-6">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Compare", href: "/compare" },
        ]}
      />
      <CompareHubClient pickerMakes={pickerMakes} />
    </main>
  );
}
