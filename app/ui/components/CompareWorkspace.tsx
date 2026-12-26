"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Chip } from "@heroui/react";
import toast from "react-hot-toast";
import { useLocale, type MessageKey } from "@/app/lib/i18n";
import {
  calculate80PercentRule,
  estimateVehiclePayload,
  getHitchClass,
} from "@/app/lib/utils/TowCalculations";
import { fetchingVehicle } from "@/app/lib/utils/VehicleUtils";
import {
  comparePagePath,
  vehiclePagePath,
} from "@/app/lib/utils/VehicleSlugs";
import type { ResolvedCompareColumn } from "@/app/lib/data/serverCatalog";
import type { ComparePickerMake } from "./CompareHubClient";
import type { Vehicles } from "@/app/lib/Types";
import Loading from "./Loading";
import { TowIcon } from "../primitives/TowIcons";
import {
  BrandMonogram,
  PRIMARY_CTA_CLASS,
  TelemetryPageHeader,
  TelemetrySelect,
  WeightInput,
} from "../primitives/TelemetryControls";

const HITCH_CODE = {
  "Class I": "c1",
  "Class II": "c2",
  "Class III": "c3",
  "Class IV": "c4",
  "Class V": "c5",
} as const;

interface CompareWorkspaceProps {
  initialColumns: ResolvedCompareColumn[];
  pickerMakes: ComparePickerMake[];
}

interface ActiveColumnState {
  make: string;
  model: string;
  availableYears: number[];
  selectedYear: number;
  vehicle: Vehicles;
  selectedTrimIdx: number;
  progression: ResolvedCompareColumn["progression"];
}

function getMaxTrimIndex(vehicle: Vehicles): number {
  let bestIdx = 0;
  let bestCap = -1;
  (vehicle.Trim || []).forEach((tr, idx) => {
    const cap = Number(tr["Max Towing Capacity"]) || 0;
    if (cap > bestCap) {
      bestCap = cap;
      bestIdx = idx;
    }
  });
  return bestIdx;
}

export default function CompareWorkspace({
  initialColumns,
  pickerMakes,
}: CompareWorkspaceProps) {
  const { t } = useLocale();
  const router = useRouter();

  const [columns, setColumns] = useState<ActiveColumnState[]>(() =>
    initialColumns.map((col) => ({
      make: col.modelRef.make,
      model: col.modelRef.model,
      availableYears: col.modelRef.years,
      selectedYear: col.selectedYear,
      vehicle: col.vehicle,
      selectedTrimIdx: getMaxTrimIndex(col.vehicle),
      progression: col.progression,
    }))
  );
  const [loadingCol, setLoadingCol] = useState<number | null>(null);
  const [testTrailerWeight, setTestTrailerWeight] = useState<number>(6500);
  const [showAddThird, setShowAddThird] = useState(false);
  const [addMake, setAddMake] = useState("RAM");
  const [addModel, setAddModel] = useState("1500");

  const modelsByMake = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const pm of pickerMakes) map.set(pm.make, pm.models);
    return map;
  }, [pickerMakes]);

  const handleYearChange = async (colIdx: number, nextYear: number) => {
    const col = columns[colIdx];
    if (!col || col.selectedYear === nextYear) return;
    setLoadingCol(colIdx);
    try {
      const fetched = await fetchingVehicle({
        Year: nextYear,
        Make: col.make,
        Model: col.model,
        Trim: [],
      });
      if (fetched && fetched.length > 0) {
        const nextVehicle = fetched[0];
        setColumns((prev) =>
          prev.map((c, idx) =>
            idx === colIdx
              ? {
                  ...c,
                  vehicle: nextVehicle,
                  selectedYear: nextYear,
                  selectedTrimIdx: getMaxTrimIndex(nextVehicle),
                }
              : c
          )
        );
      }
    } finally {
      setLoadingCol(null);
    }
  };

  const handleTrimChange = (colIdx: number, trimIdx: number) => {
    setColumns((prev) =>
      prev.map((c, idx) => (idx === colIdx ? { ...c, selectedTrimIdx: trimIdx } : c))
    );
  };

  const handleCopyShare = async () => {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(t("cmpPage.copiedShare"));
    } catch {
      toast.success(t("cmpPage.copiedShare"));
    }
  };

  const handleAddThirdSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addMake || !addModel) return;
    const targets = [
      ...columns.map((c) => ({ make: c.make, model: c.model })),
      { make: addMake, model: addModel },
    ].slice(0, 3);
    router.push(comparePagePath(targets));
  };

  const activeCaps = columns.map((c) => {
    const tr = c.vehicle.Trim?.[c.selectedTrimIdx] || c.vehicle.Trim?.[0];
    return Number(tr?.["Max Towing Capacity"]) || 0;
  });
  const highestCap = Math.max(0, ...activeCaps);

  // Determine Best Safety Margin winner for live simulator
  const bestMarginWinner = useMemo(() => {
    let bestIdx = 0;
    let bestRem = -Infinity;
    columns.forEach((_, idx) => {
      const rem = Math.round(activeCaps[idx] * 0.8) - testTrailerWeight;
      if (rem > bestRem) {
        bestRem = rem;
        bestIdx = idx;
      }
    });
    const col = columns[bestIdx];
    const cap = activeCaps[bestIdx] || 0;
    const res = calculate80PercentRule(cap, testTrailerWeight);
    return { col, cap, rem: bestRem, res };
  }, [columns, activeCaps, testTrailerWeight]);

  // Unified multi-year progression chart across compared vehicles
  const historyYears = useMemo(() => {
    const set = new Set<number>();
    for (const c of columns) {
      for (const p of c.progression) set.add(p.year);
    }
    return Array.from(set).sort((a, b) => b - a).slice(0, 10);
  }, [columns]);

  const maxHistoryCap = useMemo(() => {
    let m = 1;
    for (const c of columns) {
      for (const p of c.progression) {
        if (p.maxCapacity > m) m = p.maxCapacity;
      }
    }
    return m;
  }, [columns]);

  const titleLine = columns.map((c) => `${c.make} ${c.model}`).join(" vs ");

  const winnerToneClass =
    bestMarginWinner.res.status === "safe"
      ? "bg-emerald-500/12 border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
      : bestMarginWinner.res.status === "caution"
        ? "bg-orange-500/12 border-orange-500/40 text-orange-700 dark:text-orange-300"
        : "bg-rose-500/12 border-rose-500/40 text-rose-700 dark:text-rose-300";

  return (
    <div className="space-y-6">
      {/* Centered Telemetry Hero Banner */}
      <TelemetryPageHeader
        eyebrow={t("cmpPage.eyebrow")}
        title={titleLine}
        provenance={t("discover.provenance")}
        actions={
          <>
            <button
              type="button"
              onClick={handleCopyShare}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${PRIMARY_CTA_CLASS}`}
            >
              <TowIcon name="link" size={14} />
              <span>{t("cmpPage.copyShare")}</span>
            </button>
            {columns.length < 3 && (
              <button
                type="button"
                onClick={() => setShowAddThird((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-surface-raised border border-edge-strong text-ink hover:border-accent transition-colors cursor-pointer"
              >
                <span>+ {t("cmpPage.addThird")}</span>
              </button>
            )}
          </>
        }
      />

      {/* Optional Add 3rd Vehicle Bar */}
      {showAddThird && columns.length < 3 && (
        <form
          onSubmit={handleAddThirdSubmit}
          className="rounded-2xl bg-surface border border-accent/60 p-4 flex flex-wrap items-end justify-center gap-3"
        >
          <label className="flex flex-col gap-1 text-xs font-semibold text-ink-muted min-w-[160px]">
            <span>{t("cmpPage.selectMake")}</span>
            <TelemetrySelect
              name="addMake"
              value={addMake}
              onChange={(mk) => {
                setAddMake(mk);
                setAddModel((modelsByMake.get(mk) || [])[0] || "");
              }}
            >
              {pickerMakes.map((pm) => (
                <option key={pm.make} value={pm.make}>
                  {pm.make}
                </option>
              ))}
            </TelemetrySelect>
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-ink-muted min-w-[180px]">
            <span>{t("cmpPage.selectModel")}</span>
            <TelemetrySelect
              name="addModel"
              value={addModel}
              onChange={(mdl) => setAddModel(mdl)}
            >
              {(modelsByMake.get(addMake) || []).map((mdl) => (
                <option key={mdl} value={mdl}>
                  {mdl}
                </option>
              ))}
            </TelemetrySelect>
          </label>
          <button
            type="submit"
            className={`h-10 px-5 rounded-full text-xs font-bold cursor-pointer ${PRIMARY_CTA_CLASS}`}
          >
            {t("cmpPage.addThird")}
          </button>
        </form>
      )}

      {/* Live Trailer-Weight Pass/Fail Simulator + Best Safety Margin Winner Callout */}
      <section className="rounded-2xl bg-surface border border-edge shadow-md p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-ink">{t("cmpPage.simTitle")}</h2>
            <p className="text-xs text-ink-muted mt-0.5">{t("cmpPage.simSub")}</p>
          </div>
          <WeightInput
            name="simTrailerWeight"
            value={testTrailerWeight}
            min={500}
            max={38000}
            step={250}
            ariaLabel={t("rev.filterWeight")}
            onChange={(val) =>
              setTestTrailerWeight(Math.max(0, Math.min(38000, Number(val) || 0)))
            }
            className="w-36 shrink-0"
          />
        </div>

        <input
          type="range"
          min={1000}
          max={Math.max(15000, highestCap)}
          step={250}
          aria-label={t("rev.filterWeight")}
          value={Math.min(testTrailerWeight, Math.max(15000, highestCap))}
          onChange={(e) => setTestTrailerWeight(Number(e.target.value))}
          className="w-full accent-[rgb(var(--tw-accent))] cursor-pointer"
        />

        {/* Best Safety Margin Winner Banner */}
        {bestMarginWinner.col && (
          <div
            className={`rounded-xl border px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold ${winnerToneClass}`}
          >
            <span className="flex flex-wrap items-center gap-1.5">
              <TowIcon name="shield" size={15} />
              <span>{t("cmpPage.bestMargin", { lbs: testTrailerWeight.toLocaleString() })}:</span>
              <strong className="text-ink font-extrabold">
                {bestMarginWinner.col.selectedYear} {bestMarginWinner.col.make} {bestMarginWinner.col.model}
              </strong>
            </span>
            <span className="font-mono font-black tabular-nums">
              {bestMarginWinner.res.utilizationPercent}% ·{" "}
              {bestMarginWinner.rem >= 0
                ? `+${bestMarginWinner.rem.toLocaleString()}`
                : bestMarginWinner.rem.toLocaleString()}{" "}
              lbs
            </span>
          </div>
        )}

        <div className={`grid grid-cols-1 ${columns.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2"} gap-3`}>
          {columns.map((col, idx) => {
            const cap = activeCaps[idx];
            const res = calculate80PercentRule(cap, testTrailerWeight);
            const verdictTone =
              res.status === "safe"
                ? "bg-emerald-500/12 border-emerald-500/35 text-emerald-700 dark:text-emerald-400"
                : res.status === "caution"
                  ? "bg-orange-500/12 border-orange-500/40 text-orange-700 dark:text-orange-300"
                  : "bg-rose-500/12 border-rose-500/40 text-rose-700 dark:text-rose-400";
            const barTone =
              res.status === "safe"
                ? "bg-emerald-600 dark:bg-emerald-400"
                : res.status === "caution"
                  ? "bg-orange-600 dark:bg-orange-400"
                  : "bg-rose-600 dark:bg-rose-400";
            const verdictLabel =
              res.status === "safe"
                ? t("cmpPage.verdictSafe")
                : res.status === "caution"
                  ? t("cmpPage.verdictCaution")
                  : t("cmpPage.verdictOver");
            const remaining = Math.round(cap * 0.8) - testTrailerWeight;
            const remFormatted =
              remaining >= 0 ? `+${remaining.toLocaleString()}` : remaining.toLocaleString();

            return (
              <div key={`${col.make}-${col.model}-${idx}`} className={`rounded-xl border p-3.5 space-y-2 ${verdictTone}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-ink">
                    {col.selectedYear} {col.make} {col.model}
                  </span>
                  <span className="text-[11px] font-mono font-black uppercase px-2 py-0.5 rounded-full bg-surface/90 border border-edge">
                    {verdictLabel}
                  </span>
                </div>
                <div aria-hidden="true" className="h-1.5 w-full rounded-full bg-surface/80 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${barTone}`}
                    style={{ width: `${Math.min(100, res.utilizationPercent)}%` }}
                  />
                </div>
                <p className="text-xs font-mono tabular-nums font-semibold">
                  {t("cmpPage.verdictLine", {
                    pct: res.utilizationPercent,
                    cap: cap.toLocaleString(),
                    rem: remFormatted,
                  })}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Side-by-Side Spec Matrix */}
      <section className="rounded-2xl bg-surface border border-edge shadow-md overflow-hidden">
        <div tabIndex={0} role="region" aria-label={titleLine} className="tw-table-wrapper">
          <table className="tw-responsive-table text-sm">
            <caption className="sr-only">{titleLine}</caption>
            <thead className="bg-surface-deep border-b border-edge">
              <tr>
                <th scope="col" className="p-4 text-left text-xs uppercase tracking-wider text-ink-subtle font-bold w-40 border-b border-edge">
                  {t("cmp.specCol")}
                </th>
                {columns.map((col, idx) => (
                  <th key={`${col.make}-${col.model}-${idx}`} scope="col" className="p-4 text-left align-top border-b border-edge min-w-[220px]">
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2">
                        <BrandMonogram make={col.make} size="sm" />
                        <p className="text-base font-black text-ink">
                          {col.make} {col.model}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <div className="w-24">
                          <TelemetrySelect
                            name={`col-${idx}-year`}
                            ariaLabel={`${col.make} ${col.model} ${t("cmpPage.yearSelect")}`}
                            value={col.selectedYear}
                            disabled={loadingCol === idx}
                            onChange={(val) => handleYearChange(idx, Number(val))}
                            className="py-1 text-xs font-mono font-bold"
                          >
                            {col.availableYears.map((yr) => (
                              <option key={yr} value={yr}>
                                {yr}
                              </option>
                            ))}
                          </TelemetrySelect>
                        </div>
                        {col.vehicle.Trim.length > 1 && (
                          <div className="flex-1 min-w-[140px]">
                            <TelemetrySelect
                              name={`col-${idx}-trim`}
                              ariaLabel={`${col.make} ${col.model} ${t("cmpPage.trimSelect")}`}
                              value={col.selectedTrimIdx}
                              onChange={(val) => handleTrimChange(idx, Number(val))}
                              className="py-1 text-xs"
                            >
                              {col.vehicle.Trim.map((tr, tIdx) => (
                                <option key={`${tr.TrimName}-${tIdx}`} value={tIdx}>
                                  {tr.TrimName} ({(Number(tr["Max Towing Capacity"]) || 0).toLocaleString()} lbs)
                                </option>
                              ))}
                            </TelemetrySelect>
                          </div>
                        )}
                      </div>
                      {loadingCol === idx && (
                        <div className="pt-0.5">
                          <Loading
                            size="sm"
                            label={t("select.autoLoading", { vehicle: `${col.selectedYear} ${col.make} ${col.model}` })}
                          />
                        </div>
                      )}
                      <Link
                        href={`${vehiclePagePath(col.make, col.model, col.selectedYear)}?trailerWeight=${testTrailerWeight}`}
                        className="inline-block text-xs font-bold text-accent hover:underline"
                      >
                        {t("cmpPage.openVehiclePage")}
                      </Link>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-edge/80">
              <tr>
                <th scope="row" className="p-3.5 text-left text-xs font-semibold text-ink-subtle bg-surface-deep/50">
                  {t("cmp.row.maxTow")}
                </th>
                {columns.map((_, idx) => {
                  const cap = activeCaps[idx];
                  const isWinner = columns.length > 1 && cap === highestCap && cap > 0;
                  return (
                    <td key={idx} className="p-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-lg font-mono font-black tabular-nums ${isWinner ? "text-emerald-700 dark:text-emerald-400" : "text-ink"}`}>
                          {cap.toLocaleString()} lbs
                        </span>
                        {isWinner && (
                          <Chip size="sm" color="success" variant="flat" className="h-5 text-[10px] font-bold">
                            {t("cmp.highest")}
                          </Chip>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
              <tr>
                <th scope="row" className="p-3.5 text-left text-xs font-semibold text-ink-subtle bg-surface-deep/50">
                  {t("cmp.row.safe80")}
                </th>
                {columns.map((_, idx) => (
                  <td key={idx} className="p-3.5 font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {Math.round(activeCaps[idx] * 0.8).toLocaleString()} lbs
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row" className="p-3.5 text-left text-xs font-semibold text-ink-subtle bg-surface-deep/50">
                  {t("cmp.row.estPayload")}
                </th>
                {columns.map((col, idx) => (
                  <td key={idx} className="p-3.5 font-mono font-medium tabular-nums text-ink-muted">
                    ~{estimateVehiclePayload(`${col.make} ${col.model}`, activeCaps[idx]).toLocaleString()} lbs
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row" className="p-3.5 text-left text-xs font-semibold text-ink-subtle bg-surface-deep/50">
                  {t("cmp.row.hitch")}
                </th>
                {columns.map((_, idx) => {
                  const h = getHitchClass(activeCaps[idx]);
                  const code = HITCH_CODE[h.hitchClass];
                  return (
                    <td key={idx} className="p-3.5">
                      <Chip size="sm" color="primary" variant="flat">
                        {t(`advisor.hitch.${code}.label` as MessageKey)} ({t(`advisor.hitch.${code}.recv` as MessageKey)})
                      </Chip>
                    </td>
                  );
                })}
              </tr>
              <tr>
                <th scope="row" className="p-3.5 text-left text-xs font-semibold text-ink-subtle bg-surface-deep/50">
                  {t("cmpPage.rowTowTypes")}
                </th>
                {columns.map((col, idx) => {
                  const types = Array.from(
                    new Set(col.vehicle.Trim.map((tr) => tr.TowType || "Bumper Pull - Weight Carrying"))
                  );
                  return (
                    <td key={idx} className="p-3.5 text-xs text-ink-muted">
                      {types.join(", ")}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <th scope="row" className="p-3.5 text-left text-xs font-semibold text-ink-subtle bg-surface-deep/50">
                  {t("cmp.row.engine")}
                </th>
                {columns.map((col, idx) => {
                  const tr = col.vehicle.Trim?.[col.selectedTrimIdx] || col.vehicle.Trim?.[0];
                  return (
                    <td key={idx} className="p-3.5 text-xs sm:text-sm text-ink-muted">
                      {tr?.Engine || t("cmp.stdSpec")}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <th scope="row" className="p-3.5 text-left text-xs font-semibold text-ink-subtle bg-surface-deep/50">
                  {t("cmp.row.drivetrain")}
                </th>
                {columns.map((col, idx) => {
                  const tr = col.vehicle.Trim?.[col.selectedTrimIdx] || col.vehicle.Trim?.[0];
                  return (
                    <td key={idx} className="p-3.5 font-mono text-xs sm:text-sm text-ink-muted">
                      {tr?.Drivetrain || t("cmp.std")}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <th scope="row" className="p-3.5 text-left text-xs font-semibold text-ink-subtle bg-surface-deep/50">
                  {t("cmpPage.rowAxle")}
                </th>
                {columns.map((col, idx) => {
                  const tr = col.vehicle.Trim?.[col.selectedTrimIdx] || col.vehicle.Trim?.[0];
                  return (
                    <td key={idx} className="p-3.5 font-mono text-xs sm:text-sm font-bold text-ink">
                      {tr?.AxleRatio || "—"}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Multi-Year Max Towing History Comparison */}
      {historyYears.length > 1 && (
        <section className="rounded-2xl bg-surface border border-edge shadow-md p-5 sm:p-6 space-y-4">
          <h2 className="text-base sm:text-lg font-extrabold text-ink">{t("cmpPage.historyTitle")}</h2>
          <div className="space-y-3">
            {historyYears.map((yr) => (
              <div key={yr} className="grid grid-cols-[3.5rem_1fr] items-center gap-3">
                <span className="font-mono text-xs font-black tabular-nums text-ink">{yr}</span>
                <div className="space-y-1.5">
                  {columns.map((col, idx) => {
                    const pt = col.progression.find((p) => p.year === yr);
                    if (!pt) return null;
                    const pct = Math.max(8, Math.round((pt.maxCapacity / maxHistoryCap) * 100));
                    const barColor =
                      idx === 0
                        ? "from-teal-700 to-teal-500 dark:from-teal-500 dark:to-teal-300"
                        : idx === 1
                          ? "from-sky-700 to-sky-500 dark:from-sky-500 dark:to-sky-300"
                          : "from-orange-700 to-orange-500 dark:from-orange-500 dark:to-orange-300";
                    return (
                      <div key={idx} className="flex items-center gap-2">
                        <div className="flex-1 h-4 rounded-full bg-surface-deep border border-edge overflow-hidden">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${barColor}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11px] font-bold tabular-nums text-ink-muted whitespace-nowrap w-40 text-right">
                          {col.model}: {pt.maxCapacity.toLocaleString()} lbs
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
