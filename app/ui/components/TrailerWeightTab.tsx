"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardBody } from "@heroui/react";
import { useLocale, type MessageKey } from "@/app/lib/i18n";
import { TowIcon } from "../primitives/TowIcons";
import {
  CAUTION_CTA_CLASS,
  PRIMARY_CTA_CLASS,
  WeightInput,
} from "../primitives/TelemetryControls";
import { towCapacityPath } from "@/app/lib/utils/VehicleSlugs";

const QUICK_PRESETS = [3500, 5000, 7500, 10000] as const;

export default function TrailerWeightTab() {
  const { t } = useLocale();
  const router = useRouter();
  const [weight, setWeight] = useState("6000");
  const [apply80, setApply80] = useState(true);

  const numericWeight = Math.min(38000, Math.max(500, Math.round(Number(weight) || 5000)));
  const requiredRating = apply80 ? Math.ceil(numericWeight / 0.8) : numericWeight;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const basePath = towCapacityPath(numericWeight);
    router.push(apply80 ? basePath : `${basePath}?mode=raw`);
  };

  return (
    <Card className="tw-hero-banner shadow-md p-4 sm:p-6 mb-6 rounded-2xl">
      <CardBody className="gap-5 p-0">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-black text-ink flex items-center gap-2.5 tracking-tight">
              <TowIcon name="trailer" size={20} className="text-accent" />
              <span>{t("trailerTab.title")}</span>
            </h2>
            <p className="text-sm text-ink-muted">{t("trailerTab.sub")}</p>
          </div>
          <div className="rounded-xl bg-surface-deep border border-edge px-3.5 py-2 sm:text-right shrink-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
              {t("rev.kpiRequired")}
            </p>
            <p className="text-lg font-mono font-black tabular-nums text-accent">
              {requiredRating.toLocaleString()} <span className="text-xs font-sans font-semibold text-ink-muted">lbs</span>
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex flex-col gap-1.5 flex-1">
              <label htmlFor="trailer-tab-weight" className="text-xs font-semibold text-ink-muted">
                {t("trailerTab.weightLabel")}
              </label>
              <WeightInput
                id="trailer-tab-weight"
                name="trailerWeight"
                value={weight}
                onChange={setWeight}
                ariaLabel={t("trailerTab.weightLabel")}
              />
            </div>

            <div
              role="group"
              aria-label={t("rev.kpiMode")}
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface-deep border border-edge shrink-0"
            >
              <button
                type="button"
                aria-pressed={apply80}
                onClick={() => setApply80(true)}
                className={`px-3 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                  apply80 ? PRIMARY_CTA_CLASS : "text-ink-muted hover:text-ink transition-colors"
                }`}
              >
                {t("trailerTab.safeToggle")}
              </button>
              <button
                type="button"
                aria-pressed={!apply80}
                onClick={() => setApply80(false)}
                className={`px-3 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                  !apply80 ? CAUTION_CTA_CLASS : "text-ink-muted hover:text-ink transition-colors"
                }`}
              >
                {t("trailerTab.rawToggle")}
              </button>
            </div>

            <button
              type="submit"
              className={`h-11 px-5 rounded-xl text-sm font-bold shrink-0 cursor-pointer ${PRIMARY_CTA_CLASS}`}
            >
              {t("trailerTab.submit")} →
            </button>
          </div>

          <p className="text-xs font-mono font-semibold text-ink-subtle">
            {t("trailerTab.requiredNote", {
              lbs: requiredRating.toLocaleString(),
              mode: apply80 ? t("rev.mode80") : t("rev.modeRaw"),
            })}
          </p>
        </form>

        <div className="pt-3 border-t border-edge grid grid-cols-2 sm:grid-cols-4 gap-2">
          {QUICK_PRESETS.map((lbs) => (
            <Link
              key={lbs}
              href={apply80 ? towCapacityPath(lbs) : `${towCapacityPath(lbs)}?mode=raw`}
              className="group rounded-xl bg-surface-deep border border-edge hover:border-accent px-3 py-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <p className="text-xs font-mono font-extrabold tabular-nums text-ink group-hover:text-accent transition-colors">
                {lbs.toLocaleString()} lbs
              </p>
              <p className="text-[11px] text-ink-subtle truncate">
                {t(`tier.label.${lbs}` as MessageKey)}
              </p>
            </Link>
          ))}
        </div>
      </CardBody>
    </Card>
  );
}
