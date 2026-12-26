"use client";

import React from "react";
import Link from "next/link";
import { useLocale } from "@/app/lib/i18n";
import { TowIcon } from "../primitives/TowIcons";
import { PRIMARY_CTA_CLASS } from "../primitives/TelemetryControls";

export default function TrailerRequirementsPreview({
  compact = false,
}: {
  compact?: boolean;
}) {
  const { t } = useLocale();

  const pillars = [
    t("trailers.pillWeight"),
    t("trailers.pillCoupler"),
    t("trailers.pillAddons"),
  ];

  return (
    <section
      aria-labelledby="coming-soon-trailers-heading"
      className="rounded-2xl bg-surface border border-edge shadow-sm p-5 sm:p-6"
    >
      <div className="text-center flex flex-col items-center gap-3 max-w-2xl mx-auto">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/10 dark:bg-orange-400/10 border border-orange-600/35 dark:border-orange-400/40 text-xs font-mono font-bold uppercase tracking-wider text-orange-700 dark:text-orange-300">
          <TowIcon name="hitchBall" size={14} />
          <span>{t("trailers.badge")}</span>
        </span>

        <h2
          id="coming-soon-trailers-heading"
          className="text-lg sm:text-xl font-black text-ink tracking-tight"
        >
          {t("trailers.title")}
        </h2>

        <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
          {t("trailers.sub")}
        </p>

        <ul className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {pillars.map((label) => (
            <li
              key={label}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-deep border border-edge text-xs font-semibold text-ink-muted"
            >
              <span aria-hidden="true" className="text-accent font-bold">·</span>
              <span>{label}</span>
            </li>
          ))}
        </ul>

        {!compact && (
          <div className="pt-1">
            <Link
              href="/tow-capacity"
              className={`inline-flex items-center px-4 py-2 rounded-full text-xs font-bold ${PRIMARY_CTA_CLASS}`}
            >
              {t("trailers.cta")} →
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
