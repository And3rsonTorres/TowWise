"use client";

import React from "react";
import Link from "next/link";
import { useLocale, type MessageKey } from "@/app/lib/i18n";
import {
  comparePagePath,
  makePagePath,
  POPULAR_COMPARISONS,
  POPULAR_MAKES,
  towCapacityPath,
} from "@/app/lib/utils/VehicleSlugs";
import { BrandMonogram, CapacityMeter } from "../primitives/TelemetryControls";
import TrailerRequirementsPreview from "./TrailerRequirementsPreview";

const FEATURED_COMPARISONS = POPULAR_COMPARISONS.slice(0, 6);

const POPULAR_MAKE_META: Record<string, { maxLbs: number; span: string }> = {
  Ford: { maxLbs: 38000, span: "1999–2027" },
  Chevrolet: { maxLbs: 36000, span: "1999–2027" },
  RAM: { maxLbs: 37090, span: "2011–2027" },
  Toyota: { maxLbs: 12000, span: "1999–2027" },
  GMC: { maxLbs: 36000, span: "1999–2027" },
  Jeep: { maxLbs: 10000, span: "1999–2027" },
  Honda: { maxLbs: 5000, span: "1999–2027" },
  Nissan: { maxLbs: 11050, span: "1999–2027" },
  Subaru: { maxLbs: 5000, span: "1999–2027" },
  Rivian: { maxLbs: 11000, span: "2022–2026" },
};

const ANNOTATED_TIERS = [3500, 5000, 7500, 10000, 15000] as const;

export default function HomeDiscoveryStrip() {
  const { t } = useLocale();

  return (
    <section
      aria-label={t("discover.eyebrow")}
      className="max-w-6xl mx-auto px-3 sm:px-4 mt-10 space-y-6"
    >
      {/* Centered Discovery Header */}
      <div className="text-center flex flex-col items-center gap-1.5 max-w-3xl mx-auto">
        <span className="inline-flex items-center px-3 py-1 rounded-full bg-teal-500/10 dark:bg-teal-400/10 border border-teal-600/30 dark:border-teal-400/35 text-xs font-mono font-bold uppercase tracking-wider text-accent">
          {t("discover.eyebrow")}
        </span>
        <p className="text-xs font-mono text-ink-subtle">{t("discover.provenance")}</p>
      </div>

      {/* Bento Row: Top Automakers + Annotated Trailer Capacity Tiers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Popular Automakers with Calibrated Monogram Badges */}
        <div className="lg:col-span-7 rounded-2xl bg-surface border border-edge shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-edge">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
              {t("discover.makesTitle")}
            </h2>
            <Link
              href="/vehicles"
              className="text-xs font-bold text-accent hover:underline whitespace-nowrap"
            >
              {t("discover.allMakes", { n: 30 })}
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {POPULAR_MAKES.slice(0, 9).map((mk) => {
              const meta = POPULAR_MAKE_META[mk] || { maxLbs: 10000, span: "2000–2026" };
              return (
                <Link
                  key={mk}
                  href={makePagePath(mk)}
                  className="group rounded-xl bg-surface-deep border border-edge hover:border-accent p-3 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <article className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <BrandMonogram make={mk} size="sm" />
                      <span className="text-[11px] font-mono font-bold tabular-nums text-accent">
                        {Math.round(meta.maxLbs / 1000)}k max
                      </span>
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-ink group-hover:text-accent transition-colors truncate">
                        {mk}
                      </h3>
                      <p className="text-[11px] font-mono text-ink-subtle tabular-nums">
                        {meta.span}
                      </p>
                    </div>
                    <CapacityMeter value={meta.maxLbs} max={38000} heightClass="h-1" />
                  </article>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Annotated Trailer Capacity Tiers */}
        <div className="lg:col-span-5 rounded-2xl bg-surface border border-edge shadow-sm p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-edge">
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
                  {t("discover.tiersTitle")}
                </h2>
                <p className="text-xs text-ink-subtle mt-0.5">{t("discover.tiersSub")}</p>
              </div>
              <Link
                href="/tow-capacity"
                className="text-xs font-bold text-accent hover:underline shrink-0"
              >
                {t("nav.towFinder")} →
              </Link>
            </div>
            <div className="space-y-2">
              {ANNOTATED_TIERS.map((lbs) => {
                const req80 = Math.ceil(lbs / 0.8);
                return (
                  <Link
                    key={lbs}
                    href={towCapacityPath(lbs)}
                    className="group flex items-center justify-between gap-3 rounded-xl bg-surface-deep border border-edge hover:border-accent px-3.5 py-2.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-mono font-extrabold tabular-nums text-ink group-hover:text-accent transition-colors">
                        {lbs.toLocaleString()} lbs
                      </p>
                      <p className="text-xs text-ink-subtle truncate">
                        {t(`tier.label.${lbs}` as MessageKey)}
                      </p>
                    </div>
                    <span className="text-[11px] font-mono font-bold tabular-nums px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 shrink-0">
                      {req80.toLocaleString()}+ lbs
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Popular Head-to-Head Matchups with VS Badges */}
      <div className="rounded-2xl bg-surface border border-edge shadow-sm p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-edge">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
            {t("discover.compareTitle")}
          </h2>
          <Link href="/compare" className="text-xs font-bold text-accent hover:underline">
            {t("discover.allComparisons")}
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {FEATURED_COMPARISONS.map((cmp) => (
            <Link
              key={cmp.slug}
              href={comparePagePath(cmp.items)}
              className="group rounded-xl bg-surface-deep border border-edge hover:border-accent px-4 py-3 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <article className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono font-bold uppercase tracking-wider text-ink-subtle">
                  <span>{t(`cmpPage.cat.${cmp.category}` as MessageKey)}</span>
                  <span aria-hidden="true" className="text-accent">→</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-sm font-extrabold text-ink group-hover:text-accent transition-colors">
                  {cmp.items.map((item, idx) => (
                    <React.Fragment key={`${item.make}-${item.model}-${idx}`}>
                      {idx > 0 && (
                        <span className="px-1.5 py-0.5 rounded font-mono text-[11px] font-black text-accent bg-teal-500/10 dark:bg-teal-400/10 border border-teal-600/30">
                          VS
                        </span>
                      )}
                      <span>{item.make} {item.model}</span>
                    </React.Fragment>
                  ))}
                </div>
              </article>
            </Link>
          ))}
        </div>
      </div>

      {/* Coming Soon · Minimal Trailer Requirements Teaser */}
      <TrailerRequirementsPreview />
    </section>
  );
}
