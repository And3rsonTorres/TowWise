"use client";

import React from "react";
import Link from "next/link";
import { useLocale } from "@/app/lib/i18n";
import {
  comparePagePath,
  makePagePath,
  POPULAR_CAPACITY_TIERS,
  POPULAR_COMPARISONS,
  POPULAR_MAKES,
  towCapacityPath,
} from "@/app/lib/utils/VehicleSlugs";

const FEATURED_COMPARISONS = POPULAR_COMPARISONS.slice(0, 6);

export default function HomeDiscoveryStrip() {
  const { t } = useLocale();

  return (
    <section
      aria-label={t("discover.eyebrow")}
      className="max-w-5xl mx-auto px-3 sm:px-4 mt-10 space-y-6"
    >
      <div className="text-center space-y-1">
        <p className="text-xs font-bold uppercase tracking-wider text-accent">{t("discover.eyebrow")}</p>
        <p className="text-xs text-ink-subtle">{t("discover.provenance")}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Popular Makes */}
        <div className="rounded-2xl bg-surface border border-edge shadow-sm p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-ink">{t("discover.makesTitle")}</h2>
            <Link href="/vehicles" className="text-xs font-bold text-accent hover:underline">
              {t("discover.allMakes", { n: 30 })}
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {POPULAR_MAKES.map((mk) => (
              <Link
                key={mk}
                href={makePagePath(mk)}
                className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-surface-raised border border-edge hover:border-accent hover:text-accent text-ink transition-colors"
              >
                {mk}
              </Link>
            ))}
          </div>
        </div>

        {/* Trailer Capacity Discovery Tiers */}
        <div className="rounded-2xl bg-surface border border-edge shadow-sm p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-ink">{t("discover.tiersTitle")}</h2>
              <p className="text-xs text-ink-subtle mt-0.5">{t("discover.tiersSub")}</p>
            </div>
            <Link href="/tow-capacity" className="text-xs font-bold text-accent hover:underline shrink-0">
              {t("nav.towFinder")} →
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {POPULAR_CAPACITY_TIERS.filter((lbs) => lbs >= 3000 && lbs <= 15000).map((lbs) => (
              <Link
                key={lbs}
                href={towCapacityPath(lbs)}
                className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-surface-raised border border-edge hover:border-accent hover:text-accent text-ink transition-colors"
              >
                {lbs.toLocaleString()} lbs
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Popular Head-to-Head Matchups */}
      <div className="rounded-2xl bg-surface border border-edge shadow-sm p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-ink">{t("discover.compareTitle")}</h2>
          <Link href="/compare" className="text-xs font-bold text-accent hover:underline">
            {t("discover.allComparisons")}
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {FEATURED_COMPARISONS.map((cmp) => (
            <Link
              key={cmp.slug}
              href={comparePagePath(cmp.items)}
              className="group rounded-xl bg-surface-raised border border-edge hover:border-accent px-3.5 py-2.5 text-xs font-bold text-ink group-hover:text-accent flex items-center justify-between gap-2 transition-colors"
            >
              <span className="group-hover:text-accent">
                {cmp.items.map((i) => `${i.make} ${i.model}`).join(" vs ")}
              </span>
              <span aria-hidden="true" className="text-accent shrink-0">→</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
