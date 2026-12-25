"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useLocale } from "@/app/lib/i18n";
import { makePagePath } from "@/app/lib/utils/VehicleSlugs";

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

export default function VehicleDirectoryClient({
  makes,
  totalVehicleYears,
}: VehicleDirectoryClientProps) {
  const { t } = useLocale();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return makes;
    return makes.filter(
      (m) =>
        m.make.toLowerCase().includes(q) ||
        m.topModels.some((mdl) => mdl.toLowerCase().includes(q))
    );
  }, [makes, query]);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-accent">{t("veh.dirEyebrow")}</p>
        <h1 className="text-2xl sm:text-4xl font-black text-ink tracking-tight">{t("veh.dirTitle")}</h1>
        <p className="text-sm sm:text-base text-ink-muted max-w-3xl leading-relaxed">
          {t("veh.dirSub", {
            makes: makes.length,
            models: totalVehicleYears.toLocaleString(),
          })}
        </p>
      </header>

      <div className="max-w-md">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("veh.filterPlaceholder")}
          aria-label={t("veh.filterPlaceholder")}
          className="w-full rounded-xl bg-surface border border-edge-strong px-4 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-accent"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((mk) => (
          <Link
            key={mk.makeSlug}
            href={makePagePath(mk.make)}
            className="group rounded-2xl bg-surface border border-edge hover:border-accent shadow-sm hover:shadow-md p-5 transition-all flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-lg font-extrabold text-ink group-hover:text-accent transition-colors">
                  {mk.make}
                </h2>
                <span className="text-xs font-bold text-accent whitespace-nowrap">
                  {t("veh.upTo", { lbs: mk.maxCapacity.toLocaleString() })}
                </span>
              </div>
              <p className="text-xs text-ink-subtle mt-1">
                {t("veh.modelsCount", { n: mk.modelCount })} ·{" "}
                {t("veh.yearsSpan", { min: mk.minYear, max: mk.maxYear })}
              </p>
            </div>
            <p className="text-xs text-ink-muted line-clamp-2">
              {mk.topModels.slice(0, 5).join(", ")}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
