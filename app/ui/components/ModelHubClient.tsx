"use client";

import React from "react";
import Link from "next/link";
import { useLocale } from "@/app/lib/i18n";
import {
  comparePagePath,
  towCapacityPath,
  vehiclePagePath,
  POPULAR_CAPACITY_TIERS,
  type POPULAR_COMPARISONS,
} from "@/app/lib/utils/VehicleSlugs";
import type { ModelYearProgressionPoint } from "@/app/lib/data/serverCatalog";

interface ModelHubClientProps {
  make: string;
  model: string;
  minYear: number;
  maxYear: number;
  minCapacity: number;
  maxCapacity: number;
  progression: ModelYearProgressionPoint[];
  relatedComparisons: typeof POPULAR_COMPARISONS;
}

export default function ModelHubClient({
  make,
  model,
  minYear,
  maxYear,
  minCapacity,
  maxCapacity,
  progression,
  relatedComparisons,
}: ModelHubClientProps) {
  const { t } = useLocale();
  const safe80Max = Math.round(maxCapacity * 0.8);
  const matchingTiers = POPULAR_CAPACITY_TIERS.filter((tier) => tier <= maxCapacity).slice(-5);

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-accent">{t("veh.dirEyebrow")}</p>
        <h1 className="text-2xl sm:text-4xl font-black text-ink tracking-tight">
          {t("veh.modelTitle", { make, model, min: minYear, max: maxYear })}
        </h1>
        <p className="text-sm sm:text-base text-ink-muted max-w-3xl leading-relaxed">
          {t("veh.modelSub", { make, model, years: progression.length })}
        </p>
      </header>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-surface border border-edge p-4 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">{t("rev.col.maxTow")}</p>
          <p className="text-2xl sm:text-3xl font-black text-accent mt-1">
            {maxCapacity.toLocaleString()} <span className="text-sm font-semibold text-ink-muted">lbs</span>
          </p>
        </div>
        <div className="rounded-2xl bg-surface border border-edge p-4 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">{t("rev.col.safe80")}</p>
          <p className="text-2xl sm:text-3xl font-black text-emerald-700 dark:text-emerald-400 mt-1">
            {safe80Max.toLocaleString()} <span className="text-sm font-semibold text-ink-muted">lbs</span>
          </p>
        </div>
        <div className="rounded-2xl bg-surface border border-edge p-4 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">{t("rev.col.years")}</p>
          <p className="text-2xl sm:text-3xl font-black text-ink mt-1">
            {minYear === maxYear ? maxYear : `${minYear}–${maxYear}`}
          </p>
        </div>
        <div className="rounded-2xl bg-surface border border-edge p-4 shadow-sm flex flex-col justify-between">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">Range</p>
          <p className="text-lg sm:text-xl font-extrabold text-ink mt-1">
            {minCapacity.toLocaleString()}–{maxCapacity.toLocaleString()} lbs
          </p>
        </div>
      </div>

      {/* Year-by-Year Interactive Bar Chart */}
      <section className="rounded-2xl bg-surface border border-edge shadow-md p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg sm:text-xl font-extrabold text-ink">{t("veh.progressionTitle")}</h2>
          <Link
            href={vehiclePagePath(make, model, maxYear)}
            className="inline-flex items-center px-4 py-1.5 rounded-full text-xs font-bold bg-accent text-white hover:opacity-90 transition-opacity"
          >
            {maxYear} {t("rev.openAdvisor")} →
          </Link>
        </div>

        <div className="space-y-2.5">
          {progression.map((pt) => {
            const pct = maxCapacity > 0 ? Math.max(8, Math.round((pt.maxCapacity / maxCapacity) * 100)) : 0;
            return (
              <Link
                key={pt.year}
                href={vehiclePagePath(make, model, pt.year)}
                className="group grid grid-cols-[4rem_1fr_auto] items-center gap-3 p-2 rounded-xl hover:bg-surface-raised transition-colors"
              >
                <span className="text-sm font-black text-ink group-hover:text-accent">{pt.year}</span>
                <div className="h-6 rounded-full bg-surface-deep border border-edge overflow-hidden relative">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-teal-600 to-teal-400 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="text-right whitespace-nowrap">
                  <span className="text-xs sm:text-sm font-bold text-ink">
                    {pt.minCapacity !== pt.maxCapacity
                      ? `${pt.minCapacity.toLocaleString()}–${pt.maxCapacity.toLocaleString()} lbs`
                      : `${pt.maxCapacity.toLocaleString()} lbs`}
                  </span>
                  <span className="hidden sm:inline text-[11px] text-ink-subtle ml-2">
                    ({t("veh.configsCount", { n: pt.trimCount })})
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Related Comparisons & Capacity Tiers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {relatedComparisons.length > 0 && (
          <section className="rounded-2xl bg-surface border border-edge p-5 space-y-3">
            <h2 className="text-base font-extrabold text-ink">
              {t("veh.relatedCompares", { make, model })}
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

        {matchingTiers.length > 0 && (
          <section className="rounded-2xl bg-surface border border-edge p-5 space-y-3">
            <h2 className="text-base font-extrabold text-ink">{t("discover.tiersTitle")}</h2>
            <div className="flex flex-wrap gap-2">
              {matchingTiers.map((lbs) => (
                <Link
                  key={lbs}
                  href={towCapacityPath(lbs)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-surface-raised border border-edge hover:border-accent text-ink transition-colors"
                >
                  {lbs.toLocaleString()} lbs →
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
