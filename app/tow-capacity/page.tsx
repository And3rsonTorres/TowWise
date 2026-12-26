import type { Metadata } from "next";
import { getCatalogIndex } from "@/app/lib/data/serverCatalog";
import { filterVehiclesForTrailer } from "@/app/lib/utils/VehicleSlugs";
import Breadcrumbs from "@/app/ui/components/Breadcrumbs";
import ReverseTowFinder from "@/app/ui/components/ReverseTowFinder";
import TowCapacityHeader from "@/app/ui/components/TowCapacityHeader";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Find a Vehicle for Your Trailer Weight (80% Safe Tow Finder) · TowWise",
  description:
    "Reverse-lookup vehicles by trailer weight with TowWise's 80% continuous safety margin. Filter verified 1999–2027 trucks, SUVs, and EVs by hitch type (Bumper Pull, 5th Wheel, Gooseneck), body style, drivetrain, and model year.",
  alternates: { canonical: "/tow-capacity" },
};

export default async function TowCapacityHubPage() {
  const index = await getCatalogIndex();
  const initialData = filterVehiclesForTrailer(index.summaries, {
    trailerWeight: 5000,
    safetyRule: "80",
    groupBy: "model",
    limit: 25,
  });

  return (
    <main className="max-w-6xl w-full mx-auto px-3 sm:px-4 py-6 sm:py-8 flex-1 space-y-6">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Tow Finder", href: "/tow-capacity" },
        ]}
      />
      <TowCapacityHeader
        mode="hub"
        trailerWeight={5000}
        requiredCapacityLbs={initialData.requiredCapacityLbs}
        totalMatches={initialData.totalMatches}
      />
      <ReverseTowFinder initialData={initialData} syncRouteOnWeightChange />
    </main>
  );
}
