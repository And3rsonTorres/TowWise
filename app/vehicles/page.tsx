import type { Metadata } from "next";
import { getCatalogIndex } from "@/app/lib/data/serverCatalog";
import Breadcrumbs from "@/app/ui/components/Breadcrumbs";
import VehicleDirectoryClient, { type DirectoryMakeCard } from "@/app/ui/components/VehicleDirectoryClient";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Vehicle Towing Capacity Directory by Make & Model · TowWise",
  description:
    "Browse verified towing capacity specifications, 80% safe limits, axle ratios, and interactive safety calculators across major automakers from 1999 through 2027.",
  alternates: { canonical: "/vehicles" },
};

export default async function VehiclesDirectoryPage() {
  const index = await getCatalogIndex();
  const makes: DirectoryMakeCard[] = index.makes.map((mk) => ({
    make: mk.make,
    makeSlug: mk.makeSlug,
    modelCount: mk.modelCount,
    vehicleYearCount: mk.vehicleYearCount,
    minYear: mk.minYear,
    maxYear: mk.maxYear,
    maxCapacity: mk.maxCapacity,
    topModels: mk.models.slice(0, 6).map((m) => m.model),
  }));

  return (
    <main className="max-w-6xl w-full mx-auto px-3 sm:px-4 py-6 sm:py-8 flex-1 space-y-6">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Vehicles", href: "/vehicles" },
        ]}
      />
      <VehicleDirectoryClient makes={makes} totalVehicleYears={index.summaries.length} />
    </main>
  );
}
