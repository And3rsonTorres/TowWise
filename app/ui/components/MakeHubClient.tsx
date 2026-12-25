"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Chip } from "@heroui/react";
import { useLocale, type MessageKey } from "@/app/lib/i18n";
import { modelPagePath, vehiclePagePath } from "@/app/lib/utils/VehicleSlugs";
import type { VehicleBodyStyle } from "@/app/lib/Types";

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

export default function MakeHubClient({
  make,
  minYear,
  maxYear,
  models,
}: MakeHubClientProps) {
  const { t } = useLocale();
  const [query, setQuery] = useState("");
  const [bodyStyle, setBodyStyle] = useState<"all" | VehicleBodyStyle>("all");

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
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-accent">{t("veh.dirEyebrow")}</p>
        <h1 className="text-2xl sm:text-4xl font-black text-ink tracking-tight">
          {t("veh.makeTitle", { make })}
        </h1>
        <p className="text-sm sm:text-base text-ink-muted max-w-3xl leading-relaxed">
          {t("veh.makeSub", { make, models: models.length, min: minYear, max: maxYear })}
        </p>
      </header>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("veh.filterPlaceholder")}
          aria-label={t("veh.filterPlaceholder")}
          className="w-full sm:w-72 rounded-xl bg-surface border border-edge-strong px-4 py-2 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-accent"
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
                  ? "bg-teal-50 dark:bg-teal-950/70 text-accent border-accent"
                  : "bg-surface border-edge text-ink-muted hover:text-ink"
              }`}
            >
              {t(`rev.body.${bs}` as MessageKey)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((m) => (
          <div
            key={m.modelSlug}
            className="rounded-2xl bg-surface border border-edge hover:border-accent shadow-sm p-5 transition-colors flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <Link
                  href={modelPagePath(make, m.model)}
                  className="text-lg font-extrabold text-ink hover:text-accent hover:underline transition-colors"
                >
                  {make} {m.model}
                </Link>
                {m.isEv && (
                  <Chip size="sm" color="secondary" variant="flat" className="h-5 text-[10px] font-bold">
                    EV
                  </Chip>
                )}
              </div>
              <p className="text-xs text-ink-subtle mt-1">
                {t("veh.yearsSpan", { min: m.minYear, max: m.maxYear })} ·{" "}
                {t("veh.configsCount", { n: m.totalTrims })}
              </p>
              <p className="text-base font-black text-accent mt-2.5">
                {m.minCapacity !== m.maxCapacity
                  ? `${m.minCapacity.toLocaleString()}–${m.maxCapacity.toLocaleString()} lbs`
                  : `${m.maxCapacity.toLocaleString()} lbs`}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-edge/80 text-xs">
              <Link
                href={modelPagePath(make, m.model)}
                className="font-semibold text-ink-muted hover:text-accent transition-colors"
              >
                {t("veh.yearsSpan", { min: m.minYear, max: m.maxYear })} ({m.yearsCount})
              </Link>
              <Link
                href={vehiclePagePath(make, m.model, m.maxYear)}
                className="inline-flex items-center px-3 py-1 rounded-full font-bold bg-accent text-white hover:opacity-90 transition-opacity"
              >
                {m.maxYear} {t("rev.openAdvisor")} →
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
