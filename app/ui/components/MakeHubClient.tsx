"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Chip } from "@heroui/react";
import { useLocale, type MessageKey } from "@/app/lib/i18n";
import { modelPagePath, vehiclePagePath } from "@/app/lib/utils/VehicleSlugs";
import type { VehicleBodyStyle } from "@/app/lib/Types";
import { TowIcon, type TowIconName } from "../primitives/TowIcons";
import {
  CapacityMeter,
  getMakeMonogram,
  PRIMARY_CTA_CLASS,
  TelemetryPageHeader,
} from "../primitives/TelemetryControls";

export interface MakeModelCard {
  make: string;
  model: string;
  modelSlug: string;
  bodyStyle: VehicleBodyStyle;
  isEv: boolean;
  minYear: number;
  maxYear: number;
  yearsCount: number;
  minCapacity: number;
  maxCapacity: number;
  totalTrims: number;
}

interface MakeHubClientProps {
  make: string;
  minYear: number;
  maxYear: number;
  models: MakeModelCard[];
}

const BODY_FILTERS: ("all" | VehicleBodyStyle)[] = ["all", "truck", "suv", "compact", "van", "ev"];

const BODY_ICON_MAP: Record<VehicleBodyStyle, TowIconName> = {
  truck: "truck",
  suv: "suv",
  compact: "sedan",
  van: "car",
  ev: "bolt",
};

export default function MakeHubClient({
  make,
  minYear,
  maxYear,
  models,
}: MakeHubClientProps) {
  const { t } = useLocale();
  const [query, setQuery] = useState("");
  const [bodyStyle, setBodyStyle] = useState<"all" | VehicleBodyStyle>("all");

  const brandPeakCap = useMemo(
    () => Math.max(1000, ...models.map((m) => m.maxCapacity || 0)),
    [models]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return models.filter((m) => {
      if (q && !m.model.toLowerCase().includes(q)) return false;
      if (bodyStyle === "ev") return m.isEv;
      if (bodyStyle !== "all" && m.bodyStyle !== bodyStyle) return false;
      return true;
    });
  }, [models, query, bodyStyle]);

  return (
    <div className="space-y-6">
      <TelemetryPageHeader
        eyebrow={`${getMakeMonogram(make)} · ${t("veh.dirEyebrow")}`}
        title={t("veh.makeTitle", { make })}
        subtitle={t("veh.makeSub", { make, models: models.length, min: minYear, max: maxYear })}
        kpis={[
          { label: t("rev.col.maxTow"), value: brandPeakCap.toLocaleString(), unit: "lbs", tone: "accent" },
          { label: t("rev.col.safe80"), value: Math.round(brandPeakCap * 0.8).toLocaleString(), unit: "lbs", tone: "safe" },
          { label: t("rev.col.years"), value: minYear === maxYear ? String(maxYear) : `${minYear}–${maxYear}`, tone: "ink" },
        ]}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("veh.filterPlaceholder")}
          aria-label={t("veh.filterPlaceholder")}
          className="w-full sm:w-72 rounded-xl bg-surface border border-edge-strong px-4 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
        />
        <div className="flex flex-wrap gap-1.5">
          {BODY_FILTERS.map((bs) => (
            <button
              key={bs}
              type="button"
              aria-pressed={bodyStyle === bs}
              onClick={() => setBodyStyle(bs)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                bodyStyle === bs
                  ? "bg-teal-500/10 dark:bg-teal-400/15 text-accent border-teal-600/45 dark:border-teal-400/45"
                  : "bg-surface border-edge text-ink-muted hover:text-ink"
              }`}
            >
              {t(`rev.body.${bs}` as MessageKey)}
            </button>
          ))}
        </div>
      </div>

      {/* Semantic Stretched-Link Telemetry Model Cards (modern-web-guidance `card`) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((m) => (
          <article
            key={m.modelSlug}
            className="tw-card rounded-2xl bg-surface border border-edge shadow-sm hover:shadow-md p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <header className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-surface-deep border border-edge text-accent shrink-0">
                    <TowIcon name={m.isEv ? "bolt" : BODY_ICON_MAP[m.bodyStyle] || "car"} size={16} />
                  </span>
                  <h2 className="text-base sm:text-lg font-extrabold text-ink truncate">
                    <Link
                      href={modelPagePath(make, m.model)}
                      className="tw-card-link hover:text-accent transition-colors"
                    >
                      {make} {m.model}
                    </Link>
                  </h2>
                </div>
                {m.isEv && (
                  <Chip size="sm" color="secondary" variant="flat" className="h-5 text-[10px] font-bold shrink-0">
                    EV
                  </Chip>
                )}
              </header>

              <p className="text-xs font-mono text-ink-subtle tabular-nums">
                {t("veh.yearsSpan", { min: m.minYear, max: m.maxYear })} ·{" "}
                {t("veh.configsCount", { n: m.totalTrims })}
              </p>

              <div className="space-y-1.5">
                <p className="text-base font-mono font-black tabular-nums text-accent">
                  {m.minCapacity !== m.maxCapacity
                    ? `${m.minCapacity.toLocaleString()}–${m.maxCapacity.toLocaleString()} lbs`
                    : `${m.maxCapacity.toLocaleString()} lbs`}
                </p>
                <CapacityMeter value={m.maxCapacity} max={brandPeakCap} dualTone80 />
              </div>
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-edge/80 text-xs">
              <span className="font-mono text-ink-subtle tabular-nums">
                {t("veh.yearsSpan", { min: m.minYear, max: m.maxYear })} ({m.yearsCount})
              </span>
              <Link
                href={vehiclePagePath(make, m.model, m.maxYear)}
                className={`inline-flex items-center px-3 py-1.5 rounded-full font-bold ${PRIMARY_CTA_CLASS}`}
              >
                {m.maxYear} {t("rev.openAdvisor")} →
              </Link>
            </footer>
          </article>
        ))}
      </div>
    </div>
  );
}
