"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card, CardBody } from "@heroui/react";
import { useLocale } from "@/app/lib/i18n";
import { TowIcon } from "../primitives/TowIcons";
import { POPULAR_CAPACITY_TIERS, towCapacityPath } from "@/app/lib/utils/VehicleSlugs";

export default function TrailerWeightTab() {
  const { t } = useLocale();
  const router = useRouter();
  const [weight, setWeight] = useState("6000");
  const [apply80, setApply80] = useState(true);

  const numericWeight = Math.min(38000, Math.max(500, Math.round(Number(weight) || 5000)));
  const requiredRating = apply80 ? Math.ceil(numericWeight / 0.8) : numericWeight;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(towCapacityPath(numericWeight));
  };

  return (
    <Card className="bg-surface border border-edge shadow-md p-4 sm:p-6 mb-6 rounded-2xl">
      <CardBody className="gap-5">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-ink flex items-center gap-2.5">
            <TowIcon name="trailer" size={20} className="text-accent" />
            <span>{t("trailerTab.title")}</span>
          </h2>
          <p className="text-sm text-ink-muted mt-1">{t("trailerTab.sub")}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-ink-muted flex-1">
              <span>{t("trailerTab.weightLabel")}</span>
              <input
                type="number"
                min={500}
                max={38000}
                step={100}
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="w-full rounded-xl bg-surface-raised border border-edge-strong px-4 py-2.5 text-base font-black text-ink focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </label>

            <Button
              type="submit"
              color="primary"
              radius="full"
              className="h-11 px-6 font-bold bg-accent text-white shrink-0"
            >
              {t("trailerTab.submit")} →
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label={t("rev.kpiMode")}
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-surface-raised border border-edge"
            >
              <button
                type="button"
                aria-pressed={apply80}
                onClick={() => setApply80(true)}
                className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  apply80 ? "bg-teal-600 text-white" : "text-ink-muted hover:text-ink"
                }`}
              >
                {t("trailerTab.safeToggle")}
              </button>
              <button
                type="button"
                aria-pressed={!apply80}
                onClick={() => setApply80(false)}
                className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  !apply80 ? "bg-orange-600 text-white" : "text-ink-muted hover:text-ink"
                }`}
              >
                {t("trailerTab.rawToggle")}
              </button>
            </div>

            <p className="text-xs font-semibold text-accent">
              {t("trailerTab.requiredNote", {
                lbs: requiredRating.toLocaleString(),
                mode: apply80 ? t("rev.mode80") : t("rev.modeRaw"),
              })}
            </p>
          </div>
        </form>

        <div className="pt-2 border-t border-edge flex flex-wrap gap-1.5">
          {POPULAR_CAPACITY_TIERS.filter((lbs) => lbs >= 3000 && lbs <= 15000).map((lbs) => (
            <Link
              key={lbs}
              href={towCapacityPath(lbs)}
              className="px-3 py-1 rounded-full text-xs font-bold bg-surface-raised border border-edge hover:border-accent text-ink-muted hover:text-ink transition-colors"
            >
              {lbs.toLocaleString()} lbs
            </Link>
          ))}
        </div>
      </CardBody>
    </Card>
  );
}
