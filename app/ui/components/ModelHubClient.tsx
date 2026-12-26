"use client";

import React from "react";
import Link from "next/link";
import { useLocale, type MessageKey } from "@/app/lib/i18n";
import {
  comparePagePath,
  towCapacityPath,
  vehiclePagePath,
  POPULAR_CAPACITY_TIERS,
  type POPULAR_COMPARISONS,
} from "@/app/lib/utils/VehicleSlugs";
import type { ModelYearProgressionPoint } from "@/app/lib/data/serverCatalog";
import {
  CapacityMeter,
  getMakeMonogram,
  PRIMARY_CTA_CLASS,
  TelemetryPageHeader,
} from "../primitives/TelemetryControls";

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
      <TelemetryPageHeader
        eyebrow={`${getMakeMonogram(make)} · ${t("veh.dirEyebrow")}`}
        title={t("veh.modelTitle", { make, model, min: minYear, max: maxYear })}
        subtitle={t("veh.modelSub", { make, model, years: progression.length })}
        kpis={[
          { label: t("rev.col.maxTow"), value: maxCapacity.toLocaleString(), unit: "lbs", tone: "accent" },
          { label: t("rev.col.safe80"), value: safe80Max.toLocaleString(), unit: "lbs", tone: "safe" },
          { label: t("rev.col.years"), value: minYear === maxYear ? String(maxYear) : `${minYear}–${maxYear}`, tone: "ink" },
          {
            label: t("veh.kpiRange"),
            value: minCapacity !== maxCapacity ? `${minCapacity.toLocaleString()}–${maxCapacity.toLocaleString()}` : maxCapacity.toLocaleString(),
            unit: "lbs",
            tone: "ink",
          },
        ]}
        actions={
          <Link
            href={vehiclePagePath(make, model, maxYear)}
            className={`inline-flex items-center px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold shadow-sm ${PRIMARY_CTA_CLASS}`}
          >
            {maxYear} {t("rev.openAdvisor")} →
          </Link>
        }
      />

      {/* Year-by-Year Dual-Tone 80% Safe vs 100% Max Progression Chart */}
      <section className="rounded-2xl bg-surface border border-edge shadow-md p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-edge">
          <h2 className="text-base sm:text-lg font-extrabold text-ink">{t("veh.progressionTitle")}</h2>
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="w-3 h-2 rounded-full bg-gradient-to-r from-teal-700 to-teal-500 dark:from-teal-500 dark:to-teal-300"
              />
              {t("veh.legendSafe80")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="w-3 h-2 rounded-full bg-teal-500/20 border border-teal-500/50"
              />
              {t("veh.legendMax100")}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          {progression.map((pt) => {
            const safe80Pt = Math.round(pt.maxCapacity * 0.8);
            return (
              <Link
                key={pt.year}
                href={vehiclePagePath(make, model, pt.year)}
                className="group grid grid-cols-[3.75rem_1fr_auto] items-center gap-3 p-2.5 rounded-xl bg-surface-deep/60 hover:bg-surface-raised border border-transparent hover:border-edge transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span className="font-mono text-sm font-black tabular-nums text-ink group-hover:text-accent transition-colors">
                  {pt.year}
                </span>
                <CapacityMeter value={pt.maxCapacity} max={maxCapacity} dualTone80 heightClass="h-4" />
                <div className="text-right whitespace-nowrap font-mono tabular-nums">
                  <span className="text-xs sm:text-sm font-extrabold text-ink">
                    {pt.minCapacity !== pt.maxCapacity
                      ? `${pt.minCapacity.toLocaleString()}–${pt.maxCapacity.toLocaleString()} lbs`
                      : `${pt.maxCapacity.toLocaleString()} lbs`}
                  </span>
                  <span className="hidden md:inline text-[11px] text-emerald-700 dark:text-emerald-400 font-bold ml-2">
                    ({safe80Pt.toLocaleString()} safe)
                  </span>
                  <span className="hidden sm:inline font-sans text-[11px] text-ink-subtle ml-2">
                    · {t("veh.configsCount", { n: pt.trimCount })}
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
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
              {t("veh.relatedCompares", { make, model })}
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

        {matchingTiers.length > 0 && (
          <section className="rounded-2xl bg-surface border border-edge p-5 space-y-3">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
              {t("discover.tiersTitle")}
            </h2>
            <div className="flex flex-wrap gap-2">
              {matchingTiers.map((lbs) => {
                const tierKey = `tier.label.${lbs}` as MessageKey;
                return (
                  <Link
                    key={lbs}
                    href={towCapacityPath(lbs)}
                    className="px-3.5 py-2 rounded-xl text-xs font-mono font-bold tabular-nums bg-surface-deep border border-edge hover:border-accent text-ink transition-colors"
                    title={t(tierKey)}
                  >
                    {lbs.toLocaleString()} lbs →
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
