"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useLocale } from "@/app/lib/i18n";
import { makePagePath, POPULAR_MAKES } from "@/app/lib/utils/VehicleSlugs";
import {
  BrandMonogram,
  CapacityMeter,
  PRIMARY_CTA_CLASS,
  TelemetryPageHeader,
} from "../primitives/TelemetryControls";

export interface DirectoryMakeCard {
  make: string;
  makeSlug: string;
  modelCount: number;
  vehicleYearCount: number;
  minYear: number;
  maxYear: number;
  maxCapacity: number;
  topModels: string[];
}

interface VehicleDirectoryClientProps {
  makes: DirectoryMakeCard[];
  totalVehicleYears: number;
}

type DirectorySort = "popular" | "capacity" | "az";

const POPULAR_RANK = new Map<string, number>(
  POPULAR_MAKES.map((m, idx) => [m.toLowerCase(), idx])
);

export default function VehicleDirectoryClient({
  makes,
  totalVehicleYears,
}: VehicleDirectoryClientProps) {
  const { t } = useLocale();
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<DirectorySort>("popular");

  const globalMaxCap = useMemo(
    () => Math.max(15000, ...makes.map((m) => m.maxCapacity || 0)),
    [makes]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? makes.filter(
          (m) =>
            m.make.toLowerCase().includes(q) ||
            m.topModels.some((mdl) => mdl.toLowerCase().includes(q))
        )
      : [...makes];

    list.sort((a, b) => {
      if (sortBy === "capacity") {
        return b.maxCapacity - a.maxCapacity || a.make.localeCompare(b.make);
      }
      if (sortBy === "az") {
        return a.make.localeCompare(b.make);
      }
      const ra = POPULAR_RANK.get(a.make.toLowerCase()) ?? 999;
      const rb = POPULAR_RANK.get(b.make.toLowerCase()) ?? 999;
      if (ra !== rb) return ra - rb;
      return b.vehicleYearCount - a.vehicleYearCount || a.make.localeCompare(b.make);
    });
    return list;
  }, [makes, query, sortBy]);

  return (
    <div className="space-y-6">
      <TelemetryPageHeader
        eyebrow={t("veh.dirEyebrow")}
        title={t("veh.dirTitle")}
        subtitle={t("veh.dirSub", {
          makes: makes.length,
          models: totalVehicleYears.toLocaleString(),
        })}
        kpis={[
          { label: t("dir.kpiMakes"), value: String(makes.length), tone: "accent" },
          { label: t("dir.kpiModels"), value: totalVehicleYears.toLocaleString(), tone: "ink" },
        ]}
      />

      {/* Search & Sort Command Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("veh.filterPlaceholder")}
          aria-label={t("veh.filterPlaceholder")}
          className="w-full sm:w-80 rounded-xl bg-surface border border-edge-strong px-4 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
        />

        <div
          role="group"
          aria-label={t("veh.dirTitle")}
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface border border-edge self-start sm:self-auto"
        >
          {(
            [
              { key: "popular" as const, label: t("dir.sortPopular") },
              { key: "capacity" as const, label: t("dir.sortCapacity") },
              { key: "az" as const, label: t("dir.sortAz") },
            ] as const
          ).map((opt) => (
            <button
              key={opt.key}
              type="button"
              aria-pressed={sortBy === opt.key}
              onClick={() => setSortBy(opt.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                sortBy === opt.key
                  ? PRIMARY_CTA_CLASS
                  : "text-ink-muted hover:text-ink transition-colors"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Structured Telemetry Automaker Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((mk) => (
          <Link
            key={mk.makeSlug}
            href={makePagePath(mk.make)}
            className="group rounded-2xl bg-surface border border-edge hover:border-accent shadow-sm hover:shadow-md p-5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <article className="h-full flex flex-col justify-between gap-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <BrandMonogram make={mk.make} size="md" />
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-extrabold text-ink group-hover:text-accent transition-colors truncate">
                      {mk.make}
                    </h2>
                    <p className="text-xs font-mono text-ink-subtle tabular-nums flex flex-wrap items-center gap-x-1">
                      <span>{t("veh.modelsCount", { n: mk.modelCount })}</span>
                      <span aria-hidden="true">·</span>
                      <span className="whitespace-nowrap">
                        {t("veh.yearsSpan", { min: mk.minYear, max: mk.maxYear })}
                      </span>
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono font-black tabular-nums text-accent whitespace-nowrap shrink-0">
                  {t("veh.upTo", { lbs: mk.maxCapacity.toLocaleString() })}
                </span>
              </div>

              <CapacityMeter value={mk.maxCapacity} max={globalMaxCap} />

              <p className="text-xs text-ink-muted line-clamp-2 leading-relaxed">
                {mk.topModels.slice(0, 5).join(", ")}
              </p>
            </article>
          </Link>
        ))}
      </div>
    </div>
  );
}
