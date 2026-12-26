"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Chip } from "@heroui/react";
import { useLocale, type MessageKey } from "@/app/lib/i18n";
import { useCompare } from "./CompareProvider";
import Loading from "./Loading";
import TrailerRequirementsPreview from "./TrailerRequirementsPreview";
import { TowIcon } from "../primitives/TowIcons";
import {
  CAUTION_CTA_CLASS,
  PRIMARY_CTA_CLASS,
  TelemetrySelect,
  WeightInput,
} from "../primitives/TelemetryControls";
import {
  POPULAR_CAPACITY_TIERS,
  towCapacityPath,
  modelPagePath,
  type ReverseSearchMatch,
  type ReverseSearchOutput,
  type ReverseSortKey,
  type TowTypeKey,
} from "@/app/lib/utils/VehicleSlugs";
import type { VehicleBodyStyle, Vehicles } from "@/app/lib/Types";
import { fetchingVehicle } from "@/app/lib/utils/VehicleUtils";

interface ReverseTowFinderProps {
  initialData: ReverseSearchOutput;
  syncRouteOnWeightChange?: boolean;
  initialBodyStyle?: "all" | VehicleBodyStyle;
  initialTowType?: "all" | TowTypeKey;
  initialMake?: string;
}

const TOW_TYPES: ("all" | TowTypeKey)[] = [
  "all",
  "conventional",
  "weight_distributing",
  "fifth_wheel",
  "gooseneck",
];

const BODY_STYLES: ("all" | VehicleBodyStyle)[] = [
  "all",
  "truck",
  "suv",
  "compact",
  "van",
  "ev",
];

const DRIVETRAINS = ["all", "4WD", "AWD", "RWD", "FWD", "2WD"] as const;

type SortColumn = "vehicle" | "years" | "maxTow" | "headroom";

export default function ReverseTowFinder({
  initialData,
  syncRouteOnWeightChange = true,
  initialBodyStyle = "all",
  initialTowType = "all",
  initialMake = "",
}: ReverseTowFinderProps) {
  const { t } = useLocale();
  const router = useRouter();
  const { addToCompare } = useCompare();
  const captionId = useId();
  const advPanelId = useId();

  const [data, setData] = useState<ReverseSearchOutput>(initialData);
  const [weightInput, setWeightInput] = useState(String(initialData.trailerWeight));
  const [trailerWeight, setTrailerWeight] = useState(initialData.trailerWeight);
  const [safetyRule, setSafetyRule] = useState<"80" | "raw">(initialData.safetyMode);
  const [towType, setTowType] = useState<"all" | TowTypeKey>(initialTowType);
  const [bodyStyle, setBodyStyle] = useState<"all" | VehicleBodyStyle>(initialBodyStyle);
  const [drivetrain, setDrivetrain] = useState<string>("all");
  const [make, setMake] = useState<string>(initialMake);
  const [minYear, setMinYear] = useState<string>("");
  const [maxYear, setMaxYear] = useState<string>("");
  const [sort, setSort] = useState<ReverseSortKey>("capacity_desc");
  const [activeSortCol, setActiveSortCol] = useState<SortColumn>("maxTow");
  const [sortDir, setSortDir] = useState<"ascending" | "descending">("descending");
  const [page, setPage] = useState<number>(initialData.page || 1);
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [pinningKey, setPinningKey] = useState<string | null>(null);
  const [showMoreFilters, setShowMoreFilters] = useState(
    Boolean(initialMake || initialTowType !== "all")
  );

  const isFirstRender = useRef(true);
  const abortRef = useRef<AbortController | null>(null);

  const runQuery = useCallback(
    async (
      overrides?: Partial<{
        trailerWeight: number;
        safetyRule: "80" | "raw";
        towType: "all" | TowTypeKey;
        bodyStyle: "all" | VehicleBodyStyle;
        drivetrain: string;
        make: string;
        minYear: string;
        maxYear: string;
        sort: ReverseSortKey;
        page: number;
      }>
    ) => {
      const qWeight = overrides?.trailerWeight ?? trailerWeight;
      const qSafety = overrides?.safetyRule ?? safetyRule;
      const qTow = overrides?.towType ?? towType;
      const qBody = overrides?.bodyStyle ?? bodyStyle;
      const qDrive = overrides?.drivetrain ?? drivetrain;
      const qMake = overrides?.make ?? make;
      const qMinY = overrides?.minYear ?? minYear;
      const qMaxY = overrides?.maxYear ?? maxYear;
      const qSort = overrides?.sort ?? sort;
      const qPage = overrides?.page ?? page;

      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setIsLoading(true);

      const sp = new URLSearchParams({
        trailerWeight: String(qWeight),
        safetyRule: qSafety,
        towType: qTow,
        bodyStyle: qBody,
        drivetrain: qDrive,
        sort: qSort,
        page: String(qPage),
        limit: "25",
      });
      if (qMake) sp.set("make", qMake);
      if (/^\d{4}$/.test(qMinY)) sp.set("minYear", qMinY);
      if (/^\d{4}$/.test(qMaxY)) sp.set("maxYear", qMaxY);

      try {
        const res = await fetch(`/api/towing/search?${sp.toString()}`, { signal: ctrl.signal });
        if (!res.ok) return;
        const json = (await res.json()) as ReverseSearchOutput;
        setData(json);
      } catch (err) {
        if ((err as Error)?.name !== "AbortError") {
          console.error("Reverse lookup fetch failed:", err);
        }
      } finally {
        if (!ctrl.signal.aborted) setIsLoading(false);
      }
    },
    [trailerWeight, safetyRule, towType, bodyStyle, drivetrain, make, minYear, maxYear, sort, page]
  );

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      if (typeof window !== "undefined") {
        const sp = new URLSearchParams(window.location.search);
        if (sp.get("mode") === "raw" && safetyRule !== "raw") {
          const timerId = window.setTimeout(() => setSafetyRule("raw"), 0);
          return () => window.clearTimeout(timerId);
        }
      }
      return;
    }
    const timerId = window.setTimeout(() => {
      void runQuery();
    }, 0);
    return () => window.clearTimeout(timerId);
  }, [trailerWeight, safetyRule, towType, bodyStyle, drivetrain, make, minYear, maxYear, sort, page, runQuery]);

  const applyWeightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Math.min(38000, Math.max(500, Math.round(Number(weightInput) || 5000)));
    setWeightInput(String(parsed));
    setTrailerWeight(parsed);
    setPage(1);
    if (syncRouteOnWeightChange) {
      const target = towCapacityPath(parsed);
      router.replace(safetyRule === "raw" ? `${target}?mode=raw` : target, { scroll: false });
    }
  };

  const handleSelectPreset = (lbs: number) => {
    setWeightInput(String(lbs));
    setTrailerWeight(lbs);
    setPage(1);
    if (syncRouteOnWeightChange) {
      const target = towCapacityPath(lbs);
      router.replace(safetyRule === "raw" ? `${target}?mode=raw` : target, { scroll: false });
    }
  };

  const handleSortColumn = (col: SortColumn, colLabel: string) => {
    let nextDir: "ascending" | "descending" = "descending";
    if (activeSortCol === col) {
      nextDir = sortDir === "ascending" ? "descending" : "ascending";
    } else {
      nextDir = col === "vehicle" ? "ascending" : "descending";
    }
    setActiveSortCol(col);
    setSortDir(nextDir);

    let nextKey: ReverseSortKey = "capacity_desc";
    if (col === "vehicle") nextKey = "name_asc";
    else if (col === "years") nextKey = "year_desc";
    else if (col === "maxTow") nextKey = nextDir === "ascending" ? "capacity_asc" : "capacity_desc";
    else if (col === "headroom") nextKey = nextDir === "ascending" ? "capacity_asc" : "headroom_best";

    setSort(nextKey);
    setPage(1);
    setStatusMessage(
      t("rev.sortedStatus", {
        col: colLabel,
        dir: nextDir,
        count: data.results.length,
      })
    );
  };

  const handleReset = () => {
    setSafetyRule("80");
    setTowType("all");
    setBodyStyle("all");
    setDrivetrain("all");
    setMake("");
    setMinYear("");
    setMaxYear("");
    setSort("capacity_desc");
    setActiveSortCol("maxTow");
    setSortDir("descending");
    setPage(1);
  };

  const handlePinCompare = async (row: ReverseSearchMatch) => {
    const key = `${row.makeSlug}-${row.modelSlug}-${row.year}`;
    setPinningKey(key);
    try {
      const fetched = await fetchingVehicle({
        Year: row.year,
        Make: row.make,
        Model: row.model,
        Trim: [],
      });
      if (fetched && fetched.length > 0) {
        addToCompare(fetched[0]);
      } else {
        const fallback: Vehicles = {
          Year: row.year,
          Make: row.make,
          Model: row.model,
          Trim: [
            {
              TrimName: "Max Tow Configuration",
              "Max Towing Capacity": row.maxCapacity,
              Notes: `Tow Type: ${row.towTypes[0] || "conventional"}`,
            },
          ],
        };
        addToCompare(fallback);
      }
    } finally {
      setPinningKey(null);
    }
  };

  const activeAdvancedCount =
    (towType !== "all" ? 1 : 0) +
    (make ? 1 : 0) +
    (drivetrain !== "all" ? 1 : 0) +
    (minYear ? 1 : 0) +
    (maxYear ? 1 : 0);

  return (
    <div className="space-y-6">
      {/* Compact Top Command Bar (brings results immediately above the fold) */}
      <section
        aria-label={t("rev.eyebrow")}
        className="rounded-2xl bg-surface border border-edge shadow-sm p-4 sm:p-5 space-y-3.5"
      >
        <form onSubmit={applyWeightSubmit} className="space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            {/* Unit-Adorned Weight Input + Slider */}
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <WeightInput
                name="trailerWeight"
                value={weightInput}
                onChange={setWeightInput}
                ariaLabel={t("rev.filterWeight")}
                className="w-36 sm:w-40 shrink-0"
              />
              <input
                type="range"
                min={1000}
                max={20000}
                step={250}
                aria-label={t("rev.filterWeight")}
                value={Math.min(20000, Math.max(1000, Number(weightInput) || 5000))}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setWeightInput(String(v));
                  setTrailerWeight(v);
                  setPage(1);
                }}
                className="hidden sm:block flex-1 min-w-0 accent-[rgb(var(--tw-accent))] cursor-pointer"
              />
              <button
                type="submit"
                className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-bold shrink-0 cursor-pointer ${PRIMARY_CTA_CLASS}`}
              >
                {t("trailerTab.submit")}
              </button>
            </div>

            {/* Segmented 80%/Raw Mode Toggle + More Filters Disclosure */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div
                role="group"
                aria-label={t("rev.kpiMode")}
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface-deep border border-edge"
              >
                <button
                  type="button"
                  aria-pressed={safetyRule === "80"}
                  onClick={() => {
                    setSafetyRule("80");
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    safetyRule === "80"
                      ? PRIMARY_CTA_CLASS
                      : "text-ink-muted hover:text-ink transition-colors"
                  }`}
                >
                  {t("rev.mode80")}
                </button>
                <button
                  type="button"
                  aria-pressed={safetyRule === "raw"}
                  onClick={() => {
                    setSafetyRule("raw");
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    safetyRule === "raw"
                      ? CAUTION_CTA_CLASS
                      : "text-ink-muted hover:text-ink transition-colors"
                  }`}
                >
                  {t("rev.modeRaw")}
                </button>
              </div>

              <button
                type="button"
                aria-expanded={showMoreFilters}
                aria-controls={advPanelId}
                onClick={() => setShowMoreFilters((prev) => !prev)}
                className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl text-xs font-bold bg-surface-raised border border-edge-strong text-ink hover:border-accent transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <TowIcon name="sliders" size={14} className="text-accent" />
                <span>{showMoreFilters ? t("rev.hideFilters") : t("rev.moreFilters")}</span>
                {activeAdvancedCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1 rounded-full font-mono text-[11px] font-black text-accent bg-teal-500/15 border border-teal-600/35">
                    {activeAdvancedCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Body Style Quick Filter Strip + Live Match Readout */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-edge">
            <div className="flex flex-wrap items-center gap-1.5">
              {BODY_STYLES.map((bs) => (
                <button
                  key={bs}
                  type="button"
                  aria-pressed={bodyStyle === bs}
                  onClick={() => {
                    setBodyStyle(bs);
                    setPage(1);
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    bodyStyle === bs
                      ? "bg-teal-500/10 dark:bg-teal-400/15 text-accent border-teal-600/45 dark:border-teal-400/45"
                      : "bg-surface-deep text-ink-muted border-edge hover:text-ink hover:border-edge-strong"
                  }`}
                >
                  {t(`rev.body.${bs}` as MessageKey)}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-ink-subtle">
              <span>
                {t("rev.kpiRequired")}:{" "}
                <strong className="text-accent">{data.requiredCapacityLbs.toLocaleString()} lbs</strong>
              </span>
              <span>·</span>
              <span>
                <strong className="text-ink">{data.totalMatches.toLocaleString()}</strong>{" "}
                {t("rev.kpiMatches").toLowerCase()}
              </span>
            </div>
          </div>
        </form>

        {/* Expandable Advanced Filters Drawer */}
        {showMoreFilters && (
          <div id={advPanelId} className="pt-3.5 border-t border-edge space-y-4">
            {/* Quick Weight Presets */}
            <div className="flex flex-wrap items-center gap-1.5">
              {POPULAR_CAPACITY_TIERS.map((lbs) => (
                <button
                  key={lbs}
                  type="button"
                  onClick={() => handleSelectPreset(lbs)}
                  className={`px-2.5 py-1 rounded-full text-xs font-mono font-bold border cursor-pointer ${
                    trailerWeight === lbs
                      ? `${PRIMARY_CTA_CLASS} border-transparent`
                      : "bg-surface-deep text-ink-muted border-edge hover:border-accent hover:text-ink transition-colors"
                  }`}
                >
                  {lbs.toLocaleString()} lbs
                </button>
              ))}
            </div>

            {/* Tow Type Pills */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-ink-muted">{t("rev.filterTowType")}</span>
              <div className="flex flex-wrap gap-1.5">
                {TOW_TYPES.map((tt) => (
                  <button
                    key={tt}
                    type="button"
                    aria-pressed={towType === tt}
                    onClick={() => {
                      setTowType(tt);
                      setPage(1);
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                      towType === tt
                        ? "bg-teal-500/10 dark:bg-teal-400/15 text-accent border-teal-600/45 dark:border-teal-400/45"
                        : "bg-surface-deep text-ink-muted border-edge hover:text-ink"
                    }`}
                  >
                    {t(`rev.tow.${tt}` as MessageKey)}
                  </button>
                ))}
              </div>
            </div>

            {/* Make, Drivetrain, Year Range & Reset */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 items-end">
              <label className="flex flex-col gap-1 text-xs font-semibold text-ink-muted">
                <span>{t("rev.filterMake")}</span>
                <TelemetrySelect
                  name="make"
                  value={make}
                  onChange={(val) => {
                    setMake(val);
                    setPage(1);
                  }}
                >
                  <option value="">{t("rev.filterAll")}</option>
                  {data.facets.makes.map((mk) => (
                    <option key={mk} value={mk}>
                      {mk}
                    </option>
                  ))}
                </TelemetrySelect>
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold text-ink-muted">
                <span>{t("rev.filterDrive")}</span>
                <TelemetrySelect
                  name="drivetrain"
                  value={drivetrain}
                  onChange={(val) => {
                    setDrivetrain(val);
                    setPage(1);
                  }}
                >
                  {DRIVETRAINS.map((dr) => (
                    <option key={dr} value={dr}>
                      {dr === "all" ? t("rev.filterAll") : dr}
                    </option>
                  ))}
                </TelemetrySelect>
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold text-ink-muted">
                <span>{t("rev.filterYearMin")}</span>
                <input
                  type="number"
                  min={1999}
                  max={2027}
                  placeholder="1999"
                  value={minYear}
                  onChange={(e) => {
                    setMinYear(e.target.value);
                    setPage(1);
                  }}
                  className="w-full rounded-xl bg-surface-deep border border-edge-strong px-3 py-2 text-sm font-mono text-ink focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold text-ink-muted">
                <span>{t("rev.filterYearMax")}</span>
                <input
                  type="number"
                  min={1999}
                  max={2027}
                  placeholder="2027"
                  value={maxYear}
                  onChange={(e) => {
                    setMaxYear(e.target.value);
                    setPage(1);
                  }}
                  className="w-full rounded-xl bg-surface-deep border border-edge-strong px-3 py-2 text-sm font-mono text-ink focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
                />
              </label>

              <Button
                type="button"
                variant="flat"
                size="sm"
                radius="full"
                onPress={handleReset}
                className="h-10 font-semibold text-ink-muted hover:text-ink bg-surface-raised border border-edge"
              >
                {t("rev.resetFilters")}
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* Accessible Sort Announcement Region */}
      <div role="status" className="sr-only">
        {statusMessage}
      </div>

      {/* Results Table (Responsive Container-Query + Accessible Sort Headers + Headroom Micro-Bars) */}
      <div className="relative rounded-2xl bg-surface border border-edge shadow-md overflow-hidden">
        {isLoading && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20">
            <Loading size="sm" label={t("select.loadingCatalog")} />
          </div>
        )}
        {data.results.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-ink-muted max-w-xl mx-auto">{t("rev.noMatches")}</p>
            <Button size="sm" radius="full" variant="flat" onPress={handleReset}>
              {t("rev.resetFilters")}
            </Button>
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby={captionId}
            className={`tw-table-wrapper transition-opacity ${isLoading ? "opacity-60" : "opacity-100"}`}
          >
            <table className="tw-responsive-table tw-stack-mobile text-sm">
              <caption id={captionId} className="sr-only">
                {t("rev.tableCaption", { lbs: data.trailerWeight.toLocaleString() })}
              </caption>
              <thead className="bg-surface-deep border-b border-edge text-xs uppercase tracking-wider text-ink-subtle font-bold">
                <tr>
                  <th
                    scope="col"
                    aria-sort={activeSortCol === "vehicle" ? sortDir : undefined}
                    className="border-b border-edge"
                  >
                    <button
                      type="button"
                      {...({ "aria-description": "Sortable" } as Record<string, string>)}
                      onClick={() => handleSortColumn("vehicle", t("rev.col.vehicle"))}
                    >
                      {t("rev.col.vehicle")}
                    </button>
                  </th>
                  <th
                    scope="col"
                    aria-sort={activeSortCol === "years" ? sortDir : undefined}
                    className="border-b border-edge"
                  >
                    <button
                      type="button"
                      {...({ "aria-description": "Sortable" } as Record<string, string>)}
                      onClick={() => handleSortColumn("years", t("rev.col.years"))}
                    >
                      {t("rev.col.years")}
                    </button>
                  </th>
                  <th
                    scope="col"
                    aria-sort={activeSortCol === "maxTow" ? sortDir : undefined}
                    className="border-b border-edge"
                  >
                    <button
                      type="button"
                      {...({ "aria-description": "Sortable" } as Record<string, string>)}
                      onClick={() => handleSortColumn("maxTow", t("rev.col.maxTow"))}
                    >
                      {t("rev.col.maxTow")}
                    </button>
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-left border-b border-edge">
                    {t("rev.col.safe80")}
                  </th>
                  <th
                    scope="col"
                    aria-sort={activeSortCol === "headroom" ? sortDir : undefined}
                    className="border-b border-edge"
                  >
                    <button
                      type="button"
                      {...({ "aria-description": "Sortable" } as Record<string, string>)}
                      onClick={() => handleSortColumn("headroom", t("rev.col.headroom"))}
                    >
                      {t("rev.col.headroom")}
                    </button>
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-left border-b border-edge">
                    {t("rev.col.trims")}
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right border-b border-edge">
                    {t("rev.col.actions")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-edge/80">
                {data.results.map((row) => {
                  const rowKey = `${row.makeSlug}-${row.modelSlug}-${row.year}`;
                  const yearLabel =
                    row.minYear === row.maxYear
                      ? String(row.year)
                      : `${row.minYear}–${row.maxYear}`;
                  const utilPct =
                    row.maxCapacity > 0
                      ? Math.min(100, Math.round((data.trailerWeight / row.maxCapacity) * 100))
                      : 100;
                  const withinSafe = utilPct <= 80;

                  return (
                    <tr key={rowKey} className="hover:bg-surface-raised/50 transition-colors">
                      <th scope="row" className="px-3 py-3 text-left font-bold text-ink">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={modelPagePath(row.make, row.model)}
                            className="hover:text-accent hover:underline transition-colors"
                          >
                            {row.make} {row.model}
                          </Link>
                          {row.isEv && (
                            <Chip size="sm" color="secondary" variant="flat" className="h-5 text-[10px] font-bold">
                              EV
                            </Chip>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {row.towTypes.map((tt) => (
                            <span
                              key={tt}
                              className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-surface-deep border border-edge text-ink-subtle"
                            >
                              {t(`rev.tow.${tt}` as MessageKey)}
                            </span>
                          ))}
                        </div>
                      </th>
                      <td
                        data-label={t("rev.col.years")}
                        className="px-3 py-3 font-mono text-xs text-ink-muted tabular-nums whitespace-nowrap"
                      >
                        {yearLabel}
                      </td>
                      <td
                        data-label={t("rev.col.maxTow")}
                        className="px-3 py-3 font-mono font-extrabold text-ink tabular-nums whitespace-nowrap"
                      >
                        {row.minCapacity !== row.maxCapacity
                          ? `${row.minCapacity.toLocaleString()}–${row.maxCapacity.toLocaleString()} lbs`
                          : `${row.maxCapacity.toLocaleString()} lbs`}
                      </td>
                      <td
                        data-label={t("rev.col.safe80")}
                        className="px-3 py-3 font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap"
                      >
                        {row.safe80Capacity.toLocaleString()} lbs
                      </td>
                      <td data-label={t("rev.col.headroom")} className="px-3 py-3 min-w-[132px]">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2 font-mono text-xs tabular-nums">
                            <span
                              className={`font-bold ${
                                withinSafe
                                  ? "text-emerald-700 dark:text-emerald-400"
                                  : "text-orange-700 dark:text-orange-300"
                              }`}
                            >
                              +{Math.max(0, row.headroomLbs).toLocaleString()} lbs
                            </span>
                            <span className="text-[11px] text-ink-subtle">{utilPct}%</span>
                          </div>
                          <div
                            aria-hidden="true"
                            className="h-1.5 w-full rounded-full bg-surface-raised overflow-hidden"
                          >
                            <div
                              className={`h-full rounded-full ${
                                withinSafe ? "bg-emerald-600 dark:bg-emerald-400" : "bg-orange-600 dark:bg-orange-400"
                              }`}
                              style={{ width: `${utilPct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td data-label={t("rev.col.trims")} className="px-3 py-3 text-xs text-ink-muted whitespace-nowrap">
                        {row.allTrimsQualify
                          ? t("rev.allTrims")
                          : t("rev.selectTrims", { q: row.qualifyingTrims, t: row.totalTrims })}
                      </td>
                      <td data-label={t("rev.col.actions")} className="px-3 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={row.detailPath}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold ${PRIMARY_CTA_CLASS}`}
                          >
                            <span>{t("rev.openAdvisor")}</span>
                          </Link>
                          <button
                            type="button"
                            disabled={pinningKey === rowKey}
                            onClick={() => handlePinCompare(row)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold bg-surface-raised border border-edge-strong text-ink hover:border-accent transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <TowIcon name="scale" size={13} />
                            <span>{t("rev.pinCompare")}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {data.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-edge bg-surface-deep/70 text-xs">
            <span className="font-mono text-ink-muted font-semibold tabular-nums">
              {t("rev.pageOf", { page: data.page, total: data.totalPages })}
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                radius="full"
                variant="flat"
                isDisabled={data.page <= 1 || isLoading}
                onPress={() => setPage((p) => Math.max(1, p - 1))}
              >
                {t("rev.prev")}
              </Button>
              <Button
                size="sm"
                radius="full"
                variant="flat"
                isDisabled={data.page >= data.totalPages || isLoading}
                onPress={() => setPage((p) => Math.min(data.totalPages, p + 1))}
              >
                {t("rev.next")}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Coming Soon · Minimal Trailer Requirements Teaser */}
      <TrailerRequirementsPreview compact />
    </div>
  );
}
