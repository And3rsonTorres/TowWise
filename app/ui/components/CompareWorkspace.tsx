"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Chip } from "@heroui/react";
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

const HITCH_CODE = {
  "Class I": "c1",
  "Class II": "c2",
  "Class III": "c3",
  "Class IV": "c4",
  "Class V": "c5",
} as const;

interface ColumnState {
  make: string;
  model: string;
  availableYears: number[];
  selectedYear: number;
  vehicle: Vehicles;
  selectedTrimIdx: number;
  progression: ResolvedCompareColumn["progression"];
}

interface CompareWorkspaceProps {
  initialColumns: ResolvedCompareColumn[];
  pickerMakes: ComparePickerMake[];
}

export default function CompareWorkspace({
  initialColumns,
  pickerMakes,
}: CompareWorkspaceProps) {
  const { t } = useLocale();
  const router = useRouter();

  const [columns, setColumns] = useState<ColumnState[]>(() =>
    initialColumns.map((col) => ({
      make: col.modelRef.make,
      model: col.modelRef.model,
      availableYears: col.modelRef.years,
      selectedYear: col.selectedYear,
      vehicle: col.vehicle,
      selectedTrimIdx: 0,
      progression: col.progression,
    }))
  );

  const [testTrailerWeight, setTestTrailerWeight] = useState<number>(6000);
  const [loadingCol, setLoadingCol] = useState<number | null>(null);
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
    if (!col) return;
    setLoadingCol(colIdx);
    try {
      const fetched = await fetchingVehicle({
        Year: nextYear,
        Make: col.make,
        Model: col.model,
        Trim: [],
      });
      if (fetched?.[0]?.Trim?.length) {
        setColumns((prev) =>
          prev.map((c, idx) =>
            idx === colIdx
              ? { ...c, selectedYear: nextYear, vehicle: fetched[0], selectedTrimIdx: 0 }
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

  const handleCopyShare = () => {
    if (typeof window === "undefined") return;
    const sharePath = comparePagePath(
      columns.map((c) => ({ make: c.make, model: c.model, year: c.selectedYear }))
    );
    const fullUrl = `${window.location.origin}${sharePath}`;
    navigator.clipboard?.writeText(fullUrl);
    toast.success(t("cmpPage.copiedShare"), { id: "cmp-share" });
  };

  const handleAddThirdSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addMake || !addModel) return;
    const nextTargets = [
      ...columns.map((c) => ({ make: c.make, model: c.model })),
      { make: addMake, model: addModel },
    ];
    router.push(comparePagePath(nextTargets));
  };

  const activeCaps = columns.map((c) => {
    const trim = c.vehicle.Trim?.[c.selectedTrimIdx] || c.vehicle.Trim?.[0];
    return Number(trim?.["Max Towing Capacity"]) || 0;
  });
  const highestCap = Math.max(0, ...activeCaps);

  // Build union of recent overlapping years for multi-year chart (up to 10 most recent years)
  const historyYears = useMemo(() => {
    const allYears = new Set<number>();
    for (const col of columns) {
      for (const p of col.progression) allYears.add(p.year);
    }
    return Array.from(allYears).sort((a, b) => b - a).slice(0, 10);
  }, [columns]);

  const maxHistoryCap = useMemo(() => {
    let m = 0;
    for (const col of columns) {
      for (const p of col.progression) {
        if (p.maxCapacity > m) m = p.maxCapacity;
      }
    }
    return m || 1;
  }, [columns]);

  const titleLine = columns.map((c) => `${c.make} ${c.model}`).join(" vs ");

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-wider text-accent">{t("cmpPage.eyebrow")}</p>
          <h1 className="text-2xl sm:text-4xl font-black text-ink tracking-tight">{titleLine}</h1>
          <p className="text-xs text-ink-subtle font-medium">{t("discover.provenance")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            radius="full"
            color="primary"
            variant="flat"
            startContent={<TowIcon name="link" size={14} />}
            onPress={handleCopyShare}
            className="font-bold"
          >
            {t("cmpPage.copyShare")}
          </Button>
          {columns.length < 3 && (
            <Button
              size="sm"
              radius="full"
              variant="flat"
              onPress={() => setShowAddThird((v) => !v)}
              className="font-bold bg-surface-raised border border-edge-strong text-ink"
            >
              + {t("cmpPage.addThird")}
            </Button>
          )}
        </div>
      </header>

      {/* Optional Add 3rd Vehicle Bar */}
      {showAddThird && columns.length < 3 && (
        <form
          onSubmit={handleAddThirdSubmit}
          className="rounded-2xl bg-surface border border-accent/60 p-4 flex flex-wrap items-end gap-3"
        >
          <label className="flex flex-col gap-1 text-xs font-semibold text-ink-muted">
            <span>{t("cmpPage.selectMake")}</span>
            <select
              value={addMake}
              onChange={(e) => {
                const mk = e.target.value;
                setAddMake(mk);
                setAddModel((modelsByMake.get(mk) || [])[0] || "");
              }}
              className="rounded-xl bg-surface-raised border border-edge-strong px-3 py-2 text-sm text-ink"
            >
              {pickerMakes.map((pm) => (
                <option key={pm.make} value={pm.make}>
                  {pm.make}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-ink-muted">
            <span>{t("cmpPage.selectModel")}</span>
            <select
              value={addModel}
              onChange={(e) => setAddModel(e.target.value)}
              className="rounded-xl bg-surface-raised border border-edge-strong px-3 py-2 text-sm text-ink"
            >
              {(modelsByMake.get(addMake) || []).map((mdl) => (
                <option key={mdl} value={mdl}>
                  {mdl}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit" size="sm" radius="full" color="primary" className="h-10 px-5 font-bold bg-accent text-white">
            {t("cmpPage.addThird")}
          </Button>
        </form>
      )}

      {/* Live Trailer-Weight Pass/Fail Simulator */}
      <section className="rounded-2xl bg-surface border border-edge shadow-md p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-ink">{t("cmpPage.simTitle")}</h2>
            <p className="text-xs text-ink-muted mt-0.5">{t("cmpPage.simSub")}</p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={500}
              max={38000}
              step={250}
              aria-label={t("rev.filterWeight")}
              value={testTrailerWeight}
              onChange={(e) => setTestTrailerWeight(Math.max(0, Math.min(38000, Number(e.target.value) || 0)))}
              className="w-32 rounded-xl bg-surface-raised border border-edge-strong px-3 py-1.5 text-sm font-black text-ink focus:outline-none focus:ring-2 focus:ring-accent"
            />
            <span className="text-xs font-bold text-ink-subtle">lbs</span>
          </div>
        </div>

        <input
          type="range"
          min={1000}
          max={Math.max(15000, highestCap)}
          step={250}
          aria-label={t("rev.filterWeight")}
          value={Math.min(testTrailerWeight, Math.max(15000, highestCap))}
          onChange={(e) => setTestTrailerWeight(Number(e.target.value))}
          className="w-full accent-teal-600 cursor-pointer"
        />

        <div className={`grid grid-cols-1 ${columns.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2"} gap-3`}>
          {columns.map((col, idx) => {
            const cap = activeCaps[idx];
            const res = calculate80PercentRule(cap, testTrailerWeight);
            const verdictTone =
              res.status === "safe"
                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-400"
                : res.status === "caution"
                  ? "bg-orange-500/15 border-orange-500/40 text-orange-700 dark:text-orange-300"
                  : "bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-400";
            const verdictLabel =
              res.status === "safe"
                ? t("cmpPage.verdictSafe")
                : res.status === "caution"
                  ? t("cmpPage.verdictCaution")
                  : t("cmpPage.verdictOver");
            const remaining = Math.round(cap * 0.8) - testTrailerWeight;
            return (
              <div key={`${col.make}-${col.model}-${idx}`} className={`rounded-xl border p-3.5 ${verdictTone}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-ink">
                    {col.selectedYear} {col.make} {col.model}
                  </span>
                  <span className="text-xs font-black uppercase px-2 py-0.5 rounded-full bg-surface/80">
                    {verdictLabel}
                  </span>
                </div>
                <p className="text-xs mt-1.5 font-semibold">
                  {res.utilizationPercent}% of {cap.toLocaleString()} lbs max ·{" "}
                  {remaining >= 0 ? `+${remaining.toLocaleString()} lbs` : `${remaining.toLocaleString()} lbs`} vs 80% ceiling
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
            <thead className="bg-surface-raised border-b border-edge">
              <tr>
                <th scope="col" className="p-4 text-left text-xs uppercase tracking-wider text-ink-subtle font-bold w-40 border-b border-edge">
                  {t("cmp.specCol")}
                </th>
                {columns.map((col, idx) => (
                  <th key={`${col.make}-${col.model}-${idx}`} scope="col" className="p-4 text-left align-top border-b border-edge min-w-[210px]">
                    <div className="space-y-2">
                      <p className="text-base font-black text-ink">
                        {col.make} {col.model}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <select
                          aria-label={`${col.make} ${col.model} ${t("cmpPage.yearSelect")}`}
                          value={col.selectedYear}
                          disabled={loadingCol === idx}
                          onChange={(e) => handleYearChange(idx, Number(e.target.value))}
                          className="rounded-lg bg-surface border border-edge-strong px-2 py-1 text-xs font-bold text-ink"
                        >
                          {col.availableYears.map((yr) => (
                            <option key={yr} value={yr}>
                              {yr}
                            </option>
                          ))}
                        </select>
                        {col.vehicle.Trim.length > 1 && (
                          <select
                            aria-label={`${col.make} ${col.model} ${t("cmpPage.trimSelect")}`}
                            value={col.selectedTrimIdx}
                            onChange={(e) => handleTrimChange(idx, Number(e.target.value))}
                            className="max-w-[180px] rounded-lg bg-surface border border-edge-strong px-2 py-1 text-xs text-ink truncate"
                          >
                            {col.vehicle.Trim.map((tr, tIdx) => (
                              <option key={`${tr.TrimName}-${tIdx}`} value={tIdx}>
                                {tr.TrimName} ({(Number(tr["Max Towing Capacity"]) || 0).toLocaleString()} lbs)
                              </option>
                            ))}
                          </select>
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
                {columns.map((col, idx) => {
                  const cap = activeCaps[idx];
                  const isWinner = columns.length > 1 && cap === highestCap && cap > 0;
                  return (
                    <td key={idx} className="p-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-lg font-black ${isWinner ? "text-emerald-700 dark:text-emerald-400" : "text-ink"}`}>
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
                  <td key={idx} className="p-3.5 font-bold text-emerald-700 dark:text-emerald-400">
                    {Math.round(activeCaps[idx] * 0.8).toLocaleString()} lbs
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row" className="p-3.5 text-left text-xs font-semibold text-ink-subtle bg-surface-deep/50">
                  {t("cmp.row.estPayload")}
                </th>
                {columns.map((col, idx) => (
                  <td key={idx} className="p-3.5 font-medium text-ink-muted">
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
                    <td key={idx} className="p-3.5 text-xs sm:text-sm text-ink-muted">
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
                    <td key={idx} className="p-3.5 text-xs sm:text-sm text-ink-muted">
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
          <h2 className="text-lg font-extrabold text-ink">{t("cmpPage.historyTitle")}</h2>
          <div className="space-y-3">
            {historyYears.map((yr) => (
              <div key={yr} className="grid grid-cols-[3.5rem_1fr] items-center gap-3">
                <span className="text-xs font-black text-ink">{yr}</span>
                <div className="space-y-1.5">
                  {columns.map((col, idx) => {
                    const pt = col.progression.find((p) => p.year === yr);
                    if (!pt) return null;
                    const pct = Math.max(8, Math.round((pt.maxCapacity / maxHistoryCap) * 100));
                    const barColor =
                      idx === 0
                        ? "from-teal-600 to-teal-400"
                        : idx === 1
                          ? "from-sky-600 to-sky-400"
                          : "from-orange-600 to-orange-400";
                    return (
                      <div key={idx} className="flex items-center gap-2">
                        <div className="flex-1 h-4 rounded-full bg-surface-deep border border-edge overflow-hidden">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${barColor}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-bold text-ink-muted whitespace-nowrap w-40 text-right">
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
