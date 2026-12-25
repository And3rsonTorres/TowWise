"use client";

import React from "react";
import { useLocale } from "@/app/lib/i18n";

interface TowCapacityHeaderProps {
  mode: "hub" | "tier";
  trailerWeight: number;
  requiredCapacityLbs: number;
}

export default function TowCapacityHeader({
  mode,
  trailerWeight,
  requiredCapacityLbs,
}: TowCapacityHeaderProps) {
  const { t } = useLocale();
  const formattedWeight = trailerWeight.toLocaleString();
  const formattedReq = requiredCapacityLbs.toLocaleString();

  return (
    <header className="space-y-2">
      <p className="text-xs font-bold uppercase tracking-wider text-accent">{t("rev.eyebrow")}</p>
      <h1 className="text-2xl sm:text-4xl font-black text-ink tracking-tight">
        {mode === "hub" ? t("rev.hubTitle") : t("rev.tierTitle", { lbs: formattedWeight })}
      </h1>
      <p className="text-sm sm:text-base text-ink-muted max-w-3xl leading-relaxed">
        {mode === "hub"
          ? t("rev.hubSub")
          : t("rev.tierSub80", { lbs: formattedWeight, req: formattedReq })}
      </p>
      <p className="text-xs text-ink-subtle font-medium">{t("discover.provenance")}</p>
    </header>
  );
}
