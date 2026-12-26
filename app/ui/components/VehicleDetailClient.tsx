"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLocale, type MessageKey } from "@/app/lib/i18n";
import TowingTable from "./TowingTables";
import {
  comparePagePath,
  normalizeDrivetrainKey,
  normalizeTowTypeKey,
  vehiclePagePath,
  type POPULAR_COMPARISONS,
  type TowTypeKey,
} from "@/app/lib/utils/VehicleSlugs";
import type { Vehicles } from "@/app/lib/Types";
import {
  getMakeMonogram,
  PRIMARY_CTA_CLASS,
  TelemetryPageHeader,
} from "../primitives/TelemetryControls";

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
  const [driveFilter, setDriveFilter] = useState<string>("all");
  const [towTypeFilter, setTowTypeFilter] = useState<"all" | TowTypeKey>("all");
  const [sortDesc, setSortDesc] = useState(true);
  const [showAllRows, setShowAllRows] = useState(false);

  const initialTrailerWeight = useMemo(() => {
    const raw = searchParams.get("trailerWeight");
    if (!raw) return undefined;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 500 && n <= 38000 ? Math.round(n) : undefined;
  }, [searchParams]);

  const { maxCap, availableDrives, availableTowTypes } = useMemo(() => {
    let peak = 0;
    const drives = new Set<string>();
    const towTypes = new Set<TowTypeKey>();
    for (const tr of vehicle.Trim || []) {
      const c = Number(tr["Max Towing Capacity"]) || 0;
      if (c > peak) peak = c;
      const dr = normalizeDrivetrainKey(tr.Drivetrain);
      if (dr && dr !== "Standard") drives.add(dr);
      towTypes.add(normalizeTowTypeKey(tr.TowType || tr.Notes));
    }
    return {
      maxCap: peak,
      availableDrives: Array.from(drives).sort(),
      availableTowTypes: Array.from(towTypes),
    };
  }, [vehicle.Trim]);

  const filteredTrims = useMemo(() => {
    const list = (vehicle.Trim || []).filter((tr) => {
      if (driveFilter !== "all" && normalizeDrivetrainKey(tr.Drivetrain) !== driveFilter) {
        return false;
      }
      if (towTypeFilter !== "all" && normalizeTowTypeKey(tr.TowType || tr.Notes) !== towTypeFilter) {
        return false;
      }
      return true;
    });
    list.sort((a, b) => {
      const ca = Number(a["Max Towing Capacity"]) || 0;
      const cb = Number(b["Max Towing Capacity"]) || 0;
      return sortDesc ? cb - ca : ca - cb;
    });
    return list;
  }, [vehicle.Trim, driveFilter, towTypeFilter, sortDesc]);

  const displayedTrims = showAllRows ? filteredTrims.slice(0, 120) : filteredTrims.slice(0, 15);
  const vehicleTitle = `${vehicle.Year} ${vehicle.Make} ${vehicle.Model}`;

  return (
    <div className="space-y-8">
      <TelemetryPageHeader
        eyebrow={`${getMakeMonogram(vehicle.Make)} · ${t("veh.dirEyebrow")}`}
        title={vehicleTitle}
        subtitle={t("veh.yearHeroSub")}
        kpis={
          maxCap > 0
            ? [
                { label: t("rev.col.maxTow"), value: maxCap.toLocaleString(), unit: "lbs", tone: "accent" },
                {
                  label: t("rev.col.safe80"),
                  value: Math.round(maxCap * 0.8).toLocaleString(),
                  unit: "lbs",
                  tone: "safe",
                },
                { label: t("rev.col.trims"), value: String(vehicle.Trim.length), tone: "ink" },
              ]
            : undefined
        }
      />

      {/* Full Interactive TowWise Telemetry Suite */}
      <TowingTable
        vehicle={vehicle}
        initialTrailerWeight={initialTrailerWeight}
        showDedicatedPageLink={false}
      />

      {/* Full Crawlable & Filterable Configuration Matrix */}
      {vehicle.Trim.length > 1 && (
        <section className="rounded-2xl bg-surface border border-edge shadow-md overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-edge flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <h2 className="text-base sm:text-lg font-extrabold text-ink">
              {t("veh.allConfigsTitle", { n: filteredTrims.length })}
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              {availableDrives.length > 1 && (
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    aria-pressed={driveFilter === "all"}
                    onClick={() => setDriveFilter("all")}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                      driveFilter === "all"
                        ? "bg-teal-500/10 dark:bg-teal-400/15 text-accent border-teal-600/45"
                        : "bg-surface-deep text-ink-muted border-edge hover:text-ink"
                    }`}
                  >
                    {t("veh.allDrives")}
                  </button>
                  {availableDrives.map((dr) => (
                    <button
                      key={dr}
                      type="button"
                      aria-pressed={driveFilter === dr}
                      onClick={() => setDriveFilter(dr)}
                      className={`px-2.5 py-1 rounded-full text-xs font-mono font-bold border cursor-pointer ${
                        driveFilter === dr
                          ? "bg-teal-500/10 dark:bg-teal-400/15 text-accent border-teal-600/45"
                          : "bg-surface-deep text-ink-muted border-edge hover:text-ink"
                      }`}
                    >
                      {dr}
                    </button>
                  ))}
                </div>
              )}

              {availableTowTypes.length > 1 && (
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    aria-pressed={towTypeFilter === "all"}
                    onClick={() => setTowTypeFilter("all")}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                      towTypeFilter === "all"
                        ? "bg-teal-500/10 dark:bg-teal-400/15 text-accent border-teal-600/45"
                        : "bg-surface-deep text-ink-muted border-edge hover:text-ink"
                    }`}
                  >
                    {t("veh.allTowTypes")}
                  </button>
                  {availableTowTypes.map((tt) => (
                    <button
                      key={tt}
                      type="button"
                      aria-pressed={towTypeFilter === tt}
                      onClick={() => setTowTypeFilter(tt)}
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                        towTypeFilter === tt
                          ? "bg-teal-500/10 dark:bg-teal-400/15 text-accent border-teal-600/45"
                          : "bg-surface-deep text-ink-muted border-edge hover:text-ink"
                      }`}
                    >
                      {t(`rev.tow.${tt}` as MessageKey)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label={t("veh.allConfigsTitle", { n: filteredTrims.length })}
            className="tw-table-wrapper"
          >
            <table className="tw-responsive-table tw-stack-mobile text-xs sm:text-sm">
              <caption className="sr-only">
                {vehicleTitle} — {t("veh.allConfigsTitle", { n: filteredTrims.length })}
              </caption>
              <thead className="bg-surface-deep border-b border-edge text-[11px] uppercase tracking-wider text-ink-subtle font-bold">
                <tr>
                  <th scope="col" className="px-3 py-2.5 text-left border-b border-edge">{t("veh.colTrim")}</th>
                  <th scope="col" className="px-3 py-2.5 text-left border-b border-edge">{t("veh.colEngine")}</th>
                  <th scope="col" className="px-3 py-2.5 text-left border-b border-edge">{t("veh.colDrive")}</th>
                  <th scope="col" className="px-3 py-2.5 text-left border-b border-edge">{t("veh.colTowType")}</th>
                  <th scope="col" className="px-3 py-2.5 text-left border-b border-edge">{t("veh.colAxle")}</th>
                  <th
                    scope="col"
                    aria-sort={sortDesc ? "descending" : "ascending"}
                    className="border-b border-edge text-right"
                  >
                    <button
                      type="button"
                      {...({ "aria-description": "Sortable" } as Record<string, string>)}
                      onClick={() => setSortDesc((v) => !v)}
                      className="justify-end"
                    >
                      {t("veh.colMaxTow")}
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-edge/80">
                {displayedTrims.map((tr, idx) => (
                  <tr key={`${tr.TrimName}-${idx}`} className="hover:bg-surface-raised/50">
                    <th scope="row" className="px-3 py-2.5 text-left font-semibold text-ink">
                      {tr.TrimName}
                    </th>
                    <td data-label={t("veh.colEngine")} className="px-3 py-2.5 text-ink-muted">
                      {tr.Engine || "—"}
                    </td>
                    <td data-label={t("veh.colDrive")} className="px-3 py-2.5 font-mono text-xs text-ink-muted whitespace-nowrap">
                      {tr.Drivetrain || "—"}
                    </td>
                    <td data-label={t("veh.colTowType")} className="px-3 py-2.5 text-ink-muted whitespace-nowrap">
                      {tr.TowType || "Bumper Pull - Weight Carrying"}
                    </td>
                    <td data-label={t("veh.colAxle")} className="px-3 py-2.5 font-mono text-xs font-bold text-ink whitespace-nowrap">
                      {tr.AxleRatio || "—"}
                    </td>
                    <td data-label={t("veh.colMaxTow")} className="px-3 py-2.5 text-right font-mono font-black tabular-nums text-accent whitespace-nowrap">
                      {(Number(tr["Max Towing Capacity"]) || 0).toLocaleString()} lbs
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredTrims.length > 15 && (
            <div className="px-4 py-3 border-t border-edge bg-surface-deep/60 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAllRows((v) => !v)}
                className="px-4 py-1.5 rounded-full text-xs font-bold text-accent bg-surface border border-edge-strong hover:border-accent transition-colors cursor-pointer"
              >
                {showAllRows
                  ? t("veh.showFewerConfigs")
                  : t("veh.showAllConfigs", { n: filteredTrims.length })}
              </button>
            </div>
          )}
        </section>
      )}

      {/* Sibling Model Years & Head-to-Head Comparisons */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {availableYears.length > 1 && (
          <section className="rounded-2xl bg-surface border border-edge p-5 space-y-3">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">{t("veh.otherYears")}</h2>
            <div className="flex flex-wrap gap-1.5">
              {availableYears.map((yr) => (
                <Link
                  key={yr}
                  href={vehiclePagePath(vehicle.Make, vehicle.Model, yr)}
                  aria-current={yr === vehicle.Year ? "page" : undefined}
                  className={`px-3 py-1 rounded-full font-mono text-xs font-bold border ${
                    yr === vehicle.Year
                      ? `${PRIMARY_CTA_CLASS} border-transparent`
                      : "bg-surface-deep border-edge text-ink-muted hover:border-accent hover:text-ink transition-colors"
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
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
              {t("veh.relatedCompares", { make: vehicle.Make, model: vehicle.Model })}
            </h2>
            <div className="flex flex-wrap gap-2">
              {relatedComparisons.map((cmp) => (
                <Link
                  key={cmp.slug}
                  href={comparePagePath(cmp.items)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-surface-deep border border-edge hover:border-accent text-ink transition-colors"
                >
                  {cmp.items.map((item, idx) => (
                    <React.Fragment key={`${item.make}-${item.model}-${idx}`}>
                      {idx > 0 && (
                        <span className="px-1.5 py-0.5 rounded font-mono text-[10px] font-black text-accent bg-teal-500/10">
                          VS
                        </span>
                      )}
                      <span>{item.make} {item.model}</span>
                    </React.Fragment>
                  ))}
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
