"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLocale } from "@/app/lib/i18n";
import TowingTable from "./TowingTables";
import {
  comparePagePath,
  vehiclePagePath,
  type POPULAR_COMPARISONS,
} from "@/app/lib/utils/VehicleSlugs";
import type { Vehicles } from "@/app/lib/Types";

interface VehicleDetailClientProps {
  vehicle: Vehicles;
  availableYears: number[];
  relatedComparisons: typeof POPULAR_COMPARISONS;
}

export default function VehicleDetailClient({
  vehicle,
  availableYears,
  relatedComparisons,
}: VehicleDetailClientProps) {
  const { t } = useLocale();
  const searchParams = useSearchParams();

  const initialTrailerWeight = useMemo(() => {
    const raw = searchParams.get("trailerWeight");
    if (!raw) return undefined;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 500 && n <= 38000 ? Math.round(n) : undefined;
  }, [searchParams]);

  const vehicleTitle = `${vehicle.Year} ${vehicle.Make} ${vehicle.Model}`;

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-accent">{t("veh.dirEyebrow")}</p>
        <h1 className="text-2xl sm:text-4xl font-black text-ink tracking-tight">
          {vehicleTitle}
        </h1>
        <p className="text-sm sm:text-base text-ink-muted max-w-3xl leading-relaxed">
          {t("veh.yearHeroSub")}
        </p>
      </header>

      {/* Full Interactive TowWise Telemetry Suite */}
      <TowingTable
        vehicle={vehicle}
        initialTrailerWeight={initialTrailerWeight}
        showDedicatedPageLink={false}
      />

      {/* Full Crawlable Configuration Table (responsive stacked cards on mobile) */}
      {vehicle.Trim.length > 1 && (
        <section className="rounded-2xl bg-surface border border-edge shadow-md overflow-hidden">
          <div className="px-5 py-4 border-b border-edge flex items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-extrabold text-ink">
              {t("veh.allConfigsTitle", { n: vehicle.Trim.length })}
            </h2>
          </div>
          <div
            tabIndex={0}
            role="region"
            aria-label={t("veh.allConfigsTitle", { n: vehicle.Trim.length })}
            className="tw-table-wrapper"
          >
            <table className="tw-responsive-table tw-stack-mobile text-xs sm:text-sm">
              <caption className="sr-only">
                {vehicleTitle} — {t("veh.allConfigsTitle", { n: vehicle.Trim.length })}
              </caption>
              <thead className="bg-surface-raised border-b border-edge text-[11px] uppercase tracking-wider text-ink-subtle font-bold">
                <tr>
                  <th scope="col" className="px-3 py-2.5 text-left border-b border-edge">{t("veh.colTrim")}</th>
                  <th scope="col" className="px-3 py-2.5 text-left border-b border-edge">{t("veh.colEngine")}</th>
                  <th scope="col" className="px-3 py-2.5 text-left border-b border-edge">{t("veh.colDrive")}</th>
                  <th scope="col" className="px-3 py-2.5 text-left border-b border-edge">{t("veh.colTowType")}</th>
                  <th scope="col" className="px-3 py-2.5 text-left border-b border-edge">{t("veh.colAxle")}</th>
                  <th scope="col" className="px-3 py-2.5 text-right border-b border-edge">{t("veh.colMaxTow")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-edge/80">
                {vehicle.Trim.slice(0, 60).map((tr, idx) => (
                  <tr key={`${tr.TrimName}-${idx}`} className="hover:bg-surface-raised/50">
                    <th scope="row" className="px-3 py-2.5 text-left font-semibold text-ink">
                      {tr.TrimName}
                    </th>
                    <td data-label={t("veh.colEngine")} className="px-3 py-2.5 text-ink-muted">
                      {tr.Engine || "—"}
                    </td>
                    <td data-label={t("veh.colDrive")} className="px-3 py-2.5 text-ink-muted whitespace-nowrap">
                      {tr.Drivetrain || "—"}
                    </td>
                    <td data-label={t("veh.colTowType")} className="px-3 py-2.5 text-ink-muted whitespace-nowrap">
                      {tr.TowType || "Bumper Pull - Weight Carrying"}
                    </td>
                    <td data-label={t("veh.colAxle")} className="px-3 py-2.5 text-ink-muted whitespace-nowrap">
                      {tr.AxleRatio || "—"}
                    </td>
                    <td data-label={t("veh.colMaxTow")} className="px-3 py-2.5 text-right font-extrabold text-accent whitespace-nowrap">
                      {(Number(tr["Max Towing Capacity"]) || 0).toLocaleString()} lbs
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Sibling Model Years & Head-to-Head Comparisons */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {availableYears.length > 1 && (
          <section className="rounded-2xl bg-surface border border-edge p-5 space-y-3">
            <h2 className="text-base font-extrabold text-ink">{t("veh.otherYears")}</h2>
            <div className="flex flex-wrap gap-1.5">
              {availableYears.map((yr) => (
                <Link
                  key={yr}
                  href={vehiclePagePath(vehicle.Make, vehicle.Model, yr)}
                  aria-current={yr === vehicle.Year ? "page" : undefined}
                  className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                    yr === vehicle.Year
                      ? "bg-teal-600 text-white border-teal-600"
                      : "bg-surface-raised border-edge text-ink-muted hover:border-accent hover:text-ink"
                  }`}
                >
                  {yr}
                </Link>
              ))}
            </div>
          </section>
        )}

        {relatedComparisons.length > 0 && (
          <section className="rounded-2xl bg-surface border border-edge p-5 space-y-3">
            <h2 className="text-base font-extrabold text-ink">
              {t("veh.relatedCompares", { make: vehicle.Make, model: vehicle.Model })}
            </h2>
            <div className="flex flex-wrap gap-2">
              {relatedComparisons.map((cmp) => (
                <Link
                  key={cmp.slug}
                  href={comparePagePath(cmp.items)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-surface-raised border border-edge hover:border-accent text-ink transition-colors"
                >
                  {cmp.items.map((i) => `${i.make} ${i.model}`).join(" vs ")} →
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
