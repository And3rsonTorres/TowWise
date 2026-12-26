"use client";

import React from "react";
import { useLocale } from "@/app/lib/i18n";
import { TelemetryPageHeader } from "../primitives/TelemetryControls";

interface TowCapacityHeaderProps {
  mode: "hub" | "tier";
  trailerWeight: number;
  requiredCapacityLbs: number;
  totalMatches?: number;
}

export default function TowCapacityHeader({
  mode,
  trailerWeight,
  requiredCapacityLbs,
  totalMatches,
}: TowCapacityHeaderProps) {
  const { t } = useLocale();
  const formattedWeight = trailerWeight.toLocaleString();
  const formattedReq = requiredCapacityLbs.toLocaleString();

  return (
    <TelemetryPageHeader
      eyebrow={t("rev.eyebrow")}
      title={mode === "hub" ? t("rev.hubTitle") : t("rev.tierTitle", { lbs: formattedWeight })}
      subtitle={
        mode === "hub"
          ? t("rev.hubSub")
          : t("rev.tierSub80", { lbs: formattedWeight, req: formattedReq })
      }
      provenance={t("discover.provenance")}
      kpis={[
        {
          label: t("rev.kpiRequired"),
          value: formattedReq,
          unit: "lbs",
          tone: "accent",
        },
        ...(typeof totalMatches === "number"
          ? [
              {
                label: t("rev.kpiMatches"),
                value: totalMatches.toLocaleString(),
                tone: "ink" as const,
              },
            ]
          : []),
      ]}
    />
  );
}
