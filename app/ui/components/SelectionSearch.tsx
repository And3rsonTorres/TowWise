"use client";
import React, { useEffect, useReducer, createContext, useState, useCallback, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { fetchCatalogAndTrims, processingVehicles, fetchingVehicle } from "@/app/lib/utils/VehicleUtils";
import {
  clearRecentVehicles,
  getRecentVehiclesSnapshot,
  getServerRecentVehiclesSnapshot,
  saveRecentVehicle,
  subscribeRecentVehicles,
  type RecentVehicleEntry,
} from "@/app/lib/utils/RecentVehicles";
import { Button, Select, SelectItem, Tabs, Tab, Card, CardBody } from "@heroui/react";
import { CheckIcon } from "./CheckIcon";
import { Vehicles, VehicleContextType, State, Action } from "@/app/lib/Types";
import Loading from "./Loading";
import { DARK_SELECT_CLASSES } from "../primitives/TelemetryPrimitives";
import { TowIcon, type TowIconName } from "../primitives/TowIcons";
import { useLocale, type MessageKey } from "@/app/lib/i18n";

const TowingTable = dynamic(() => import("./TowingTables"));
const VinSearch = dynamic(() => import("./VinSearch"));
const AutoCompleteSearch = dynamic(() => import("./AutoComplete"));
const TrailerWeightTab = dynamic(() => import("./TrailerWeightTab"));

export const VehicleContext = createContext<VehicleContextType | null>(null);

const ACTION_FIELD_MAP: Record<Action["type"], keyof State> = {
  SET_YEAR: "year",
  SET_MAKE: "make",
  SET_MODEL: "model",
  SET_TRIM: "trim",
  SET_TRIM_INDEX: "trimIndex",
  SET_SELECTED_VEHICLE: "selectedVehicle",
  SET_MAKE_OPTIONS: "makeOptions",
  SET_MODEL_OPTIONS: "modelOptions",
  SET_TRIM_OPTIONS: "trimOptions",
  SET_LOADING: "loading",
  SET_DATA: "data",
};

const LOOKUP_TABS: { key: string; icon: TowIconName; labelKey: MessageKey }[] = [
  { key: "autocomplete", icon: "bolt", labelKey: "tab.autocomplete" },
  { key: "dropdown", icon: "sliders", labelKey: "tab.dropdown" },
  { key: "vin", icon: "vin", labelKey: "tab.vin" },
  { key: "trailer", icon: "trailer", labelKey: "tab.trailer" },
];

const INITIAL_STATE: State = {
  year: "",
  make: "",
  model: "",
  trim: "",
  trimIndex: 0,
  selectedVehicle: null,
  makeOptions: [],
  modelOptions: [],
  trimOptions: [],
  loading: true,
  data: processingVehicles(),
};

const reducer = (state: State, action: Action): State =>
  ACTION_FIELD_MAP[action.type] ? { ...state, [ACTION_FIELD_MAP[action.type]]: action.payload } : state;

export default function SearchBySelection() {
  const { t } = useLocale();
  const [activeTab, setActiveTab] = useState("autocomplete");
  const [searchError, setSearchError] = useState<string | null>(null);
  const [quickVehicle, setQuickVehicle] = useState<Vehicles | null>(null);
  const [quickSeedKey, setQuickSeedKey] = useState(0);
  const [catalogOverview, setCatalogOverview] = useState<Vehicles[]>([]);
  const [fetchNonce, setFetchNonce] = useState(0);
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);

  const recentVehicles = useSyncExternalStore(
    subscribeRecentVehicles,
    getRecentVehiclesSnapshot,
    getServerRecentVehiclesSnapshot
  );

  const recordRecent = useCallback((vehicle: Vehicles) => {
    saveRecentVehicle(vehicle);
  }, []);

  const handleQuickVehicleSelected = useCallback((vehicle: Vehicles) => {
    setQuickVehicle(vehicle);
    recordRecent(vehicle);
  }, [recordRecent]);

  useEffect(() => {
    let alive = true;
    (async () => {
      dispatch({ type: "SET_LOADING", payload: true });
      try {
        const { lookup: result, vehicles } = await fetchCatalogAndTrims();
        if (!alive) return;
        dispatch({ type: "SET_DATA", payload: result });
        setCatalogOverview(vehicles);
        if (typeof window !== "undefined") {
          const p = new URLSearchParams(window.location.search);
          const [qYear, qMake, qModel, qTrim] = [p.get("year"), p.get("make"), p.get("model"), p.get("trim") || ""];
          if (qYear && qMake && qModel && result.makeMap?.[qYear]) {
            setActiveTab("dropdown");
            dispatch({ type: "SET_YEAR", payload: qYear });
            dispatch({ type: "SET_MAKE_OPTIONS", payload: Array.from(result.makeMap[qYear] || []) });
            if (result.modelMap?.[qYear]?.[qMake]) {
              dispatch({ type: "SET_MAKE", payload: qMake });
              dispatch({ type: "SET_MODEL_OPTIONS", payload: Array.from(result.modelMap[qYear][qMake] || []) });
              if (result.trimOptionsMap?.[qYear]?.[qMake]?.[qModel]) {
                const trims = Array.from(result.trimOptionsMap[qYear][qMake][qModel] || []);
                dispatch({ type: "SET_MODEL", payload: qModel });
                dispatch({ type: "SET_TRIM_OPTIONS", payload: trims });
                const validTrim = qTrim && trims.includes(qTrim) ? qTrim : "";
                if (validTrim) dispatch({ type: "SET_TRIM", payload: validTrim });
              }
            }
          }
        }
      } catch (err) {
        console.error("Failed to load vehicle catalog:", err);
      } finally {
        if (alive) dispatch({ type: "SET_LOADING", payload: false });
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // Auto-load vehicle towing specs as soon as Year + Make + Model (and optional Trim) are chosen.
  useEffect(() => {
    if (state.loading || !state.year || !state.make || !state.model) return;
    let cancelled = false;

    fetchingVehicle({
      Year: parseInt(state.year, 10),
      Make: state.make,
      Model: state.model,
      Trim: state.trim ? [{ TrimName: state.trim }] : [],
    })
      .then((result: Vehicles[]) => {
        if (cancelled) return;
        if (result?.[0]?.Trim?.length) {
          dispatch({ type: "SET_SELECTED_VEHICLE", payload: result[0] });
          setSearchError(null);
          recordRecent(result[0]);
          if (typeof window !== "undefined") {
            const p = new URLSearchParams({ year: state.year, make: state.make, model: state.model });
            if (state.trim) p.set("trim", state.trim);
            window.history.replaceState({}, "", `${window.location.pathname}?${p.toString()}`);
          }
        } else {
          dispatch({ type: "SET_SELECTED_VEHICLE", payload: null });
          setSearchError(
            t("select.noSpecsFound", { vehicle: `${state.year} ${state.make} ${state.model} ${state.trim || ""}`.trim() })
          );
        }
      })
      .catch(() => {
        if (!cancelled) setSearchError(t("select.fetchFailed"));
      });

    return () => {
      cancelled = true;
    };
  }, [state.loading, state.year, state.make, state.model, state.trim, fetchNonce, recordRecent, t]);

  const isSearching = Boolean(
    !state.loading && state.year && state.make && state.model && !state.selectedVehicle && !searchError
  );

  const resetDownstream = (level: "year" | "make" | "model" | "trim") => {
    if (level === "year") {
      dispatch({ type: "SET_MAKE", payload: "" });
      dispatch({ type: "SET_MODEL_OPTIONS", payload: [] });
    }
    if (level === "year" || level === "make") {
      dispatch({ type: "SET_MODEL", payload: "" });
      dispatch({ type: "SET_TRIM_OPTIONS", payload: [] });
    }
    if (level !== "trim") dispatch({ type: "SET_TRIM", payload: "" });
    dispatch({ type: "SET_SELECTED_VEHICLE", payload: null });
    setSearchError(null);
  };

  const handleYearChange = (y: string) => {
    dispatch({ type: "SET_YEAR", payload: y });
    resetDownstream("year");
    dispatch({ type: "SET_MAKE_OPTIONS", payload: y && state.data?.makeMap?.[y] ? Array.from(state.data.makeMap[y]) : [] });
  };

  const handleMakeChange = (m: string) => {
    dispatch({ type: "SET_MAKE", payload: m });
    resetDownstream("make");
    dispatch({ type: "SET_MODEL_OPTIONS", payload: m && state.year && state.data?.modelMap?.[state.year]?.[m] ? Array.from(state.data.modelMap[state.year][m]) : [] });
  };

  const handleModelChange = (mod: string) => {
    dispatch({ type: "SET_MODEL", payload: mod });
    resetDownstream("model");
    const trims = mod && state.year && state.make ? state.data?.trimOptionsMap?.[state.year]?.[state.make]?.[mod] : null;
    dispatch({ type: "SET_TRIM_OPTIONS", payload: trims ? Array.from(trims) : [] });
  };

  const handleTrimChange = (trimVal: string) => {
    dispatch({ type: "SET_TRIM", payload: trimVal });
    dispatch({ type: "SET_TRIM_INDEX", payload: Math.max(0, state.trimOptions.indexOf(trimVal)) });
    resetDownstream("trim");
  };

  const handleSelectRecent = async (entry: RecentVehicleEntry) => {
    const yearStr = String(entry.Year);
    if (activeTab === "dropdown" && state.data?.makeMap?.[yearStr]) {
      const isAlreadyLoaded =
        state.year === yearStr &&
        state.make === entry.Make &&
        state.model === entry.Model &&
        !state.trim &&
        Boolean(state.selectedVehicle);
      if (isAlreadyLoaded) {
        setSearchError(null);
        return;
      }

      dispatch({ type: "SET_SELECTED_VEHICLE", payload: null });
      setSearchError(null);
      dispatch({ type: "SET_YEAR", payload: yearStr });
      dispatch({ type: "SET_MAKE_OPTIONS", payload: Array.from(state.data.makeMap[yearStr] || []) });
      dispatch({ type: "SET_MAKE", payload: entry.Make });
      dispatch({ type: "SET_MODEL_OPTIONS", payload: Array.from(state.data.modelMap?.[yearStr]?.[entry.Make] || []) });
      dispatch({ type: "SET_MODEL", payload: entry.Model });
      dispatch({
        type: "SET_TRIM_OPTIONS",
        payload: Array.from(state.data.trimOptionsMap?.[yearStr]?.[entry.Make]?.[entry.Model] || []),
      });
      dispatch({ type: "SET_TRIM", payload: "" });
      setFetchNonce((n) => n + 1);
      return;
    }

    try {
      const fetched = await fetchingVehicle({
        Year: entry.Year,
        Make: entry.Make,
        Model: entry.Model,
        Trim: [],
      });
      if (fetched?.[0]) {
        setQuickVehicle(fetched[0]);
        setQuickSeedKey((k) => k + 1);
        setActiveTab("autocomplete");
        recordRecent(fetched[0]);
        if (typeof window !== "undefined") {
          const p = new URLSearchParams({
            year: yearStr,
            make: entry.Make,
            model: entry.Model,
          });
          window.history.replaceState({}, "", `${window.location.pathname}?${p.toString()}`);
        }
      }
    } catch {
      // Ignore transient lookup failure on recent click.
    }
  };

  const renderValue = (items: any) => (
    <div className="flex items-center gap-1.5 min-w-0 max-w-full overflow-hidden">
      {items.map((item: any) => (
        <span
          key={item.key}
          title={item.textValue}
          className="inline-flex items-center gap-1.5 min-w-0 max-w-full text-sm font-semibold text-ink"
        >
          <span className="shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true">
            <CheckIcon size={16} />
          </span>
          <span className="truncate">{item.textValue}</span>
        </span>
      ))}
    </div>
  );

  if (state.loading) {
    return (
      <div className="py-12 flex justify-center">
        <Loading label={t("select.loadingCatalog")} />
      </div>
    );
  }

  const availableYears = Object.keys(state.data?.makeMap || {}).sort((a, b) => Number(b) - Number(a));
  const steps = [
    { label: t("select.year"), placeholder: t("select.pickYear"), value: state.year, options: availableYears, disabled: false, required: true, onChange: handleYearChange },
    { label: t("select.make"), placeholder: t("select.pickMake"), value: state.make, options: state.makeOptions, disabled: !state.year || !state.makeOptions.length, required: true, onChange: handleMakeChange },
    { label: t("select.model"), placeholder: t("select.pickModel"), value: state.model, options: state.modelOptions, disabled: !state.make || !state.modelOptions.length, required: true, onChange: handleModelChange },
    { label: t("select.trimOpt"), placeholder: t("select.pickTrim"), value: state.trim, options: state.trimOptions, disabled: !state.model || !state.trimOptions.length, required: false, onChange: handleTrimChange },
  ];

  return (
    <VehicleContext.Provider value={{ state, dispatch }}>
      <div className="w-full max-w-4xl mx-auto px-3 sm:px-4 mb-6">
        <div className="flex justify-center mb-4">
          <Tabs
            selectedKey={activeTab}
            onSelectionChange={(key) => setActiveTab(String(key))}
            variant="solid"
            color="primary"
            size="md"
            className="shadow-sm w-full sm:w-auto max-w-full"
            classNames={{
              base: "w-full sm:w-auto max-w-full",
              tabList:
                "bg-surface border border-edge p-1.5 sm:p-1 w-full sm:w-auto rounded-2xl sm:rounded-full grid grid-cols-2 sm:flex sm:flex-nowrap gap-1",
              tab: "px-2.5 sm:px-4 h-9 sm:h-10 text-xs sm:text-sm rounded-xl sm:rounded-full",
              cursor: "rounded-xl sm:rounded-full",
              tabContent: "text-ink-muted group-data-[selected=true]:text-primary-foreground font-semibold",
            }}
          >
            {LOOKUP_TABS.map((tab) => (
              <Tab
                key={tab.key}
                title={
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <TowIcon name={tab.icon} size={15} duotone={activeTab !== tab.key} />
                    <span>{t(tab.labelKey)}</span>
                  </div>
                }
              />
            ))}
          </Tabs>
        </div>

        {recentVehicles.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-2 mb-4 text-xs">
            <span className="inline-flex items-center gap-1.5 text-ink-muted font-semibold">
              <TowIcon name="clock" size={14} className="text-accent" />
              <span>{t("recent.label")}</span>
            </span>
            {recentVehicles.map((entry) => (
              <button
                key={`${entry.Year}-${entry.Make}-${entry.Model}`}
                type="button"
                onClick={() => handleSelectRecent(entry)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface border border-edge-strong hover:border-accent text-ink font-medium transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span>{entry.Year} {entry.Make} {entry.Model}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={clearRecentVehicles}
              className="text-ink-subtle hover:text-accent font-semibold px-2 py-1 rounded-full transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {t("recent.clear")}
            </button>
          </div>
        )}

        {activeTab === "dropdown" && (
          <Card className="bg-surface border border-edge shadow-md p-4 sm:p-6 mb-6 rounded-2xl">
            <CardBody className="gap-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-ink flex items-center gap-2.5">
                    <TowIcon name="sliders" size={20} className="text-accent" />
                    <span>{t("select.title")}</span>
                  </h2>
                  <p className="text-sm text-ink-muted mt-1">{t("select.subtitle")}</p>
                </div>
                {(state.year || state.make || state.model || state.trim || state.selectedVehicle) && (
                  <Button
                    color="default"
                    variant="flat"
                    size="sm"
                    radius="full"
                    className="rounded-full font-semibold text-ink px-4 h-8 bg-surface-raised border border-edge-strong hover:border-primary"
                    onPress={() => {
                      handleYearChange("");
                      if (typeof window !== "undefined") window.history.replaceState({}, "", window.location.pathname);
                    }}
                  >
                    {t("select.reset")}
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {steps.map((s, idx) => {
                  const selectId = `vehicle-step-${idx}`;
                  return (
                    <div key={s.label} className="min-w-0 space-y-1.5">
                      <label htmlFor={selectId} className="block text-xs font-semibold text-ink-muted">
                        {s.label}
                        {s.required && (
                          <span className="text-rose-700 dark:text-rose-400 ml-0.5" aria-hidden="true">*</span>
                        )}
                      </label>
                      <Select
                        id={selectId}
                        isRequired={s.required}
                        aria-label={s.label}
                        placeholder={s.placeholder}
                        variant="bordered"
                        color="primary"
                        selectedKeys={s.value ? [s.value] : []}
                        onChange={(e) => s.onChange(e.target.value)}
                        isDisabled={s.disabled}
                        renderValue={renderValue}
                        classNames={DARK_SELECT_CLASSES}
                        popoverProps={{
                          classNames: {
                            content: "bg-surface border border-edge-strong text-ink shadow-lg rounded-2xl",
                          },
                        }}
                      >
                        {s.options.map((opt) => (
                          <SelectItem
                            key={opt}
                            textValue={opt}
                            className="text-ink data-[hover=true]:bg-surface-raised data-[hover=true]:text-ink font-medium"
                            classNames={{ title: "whitespace-normal break-words leading-snug" }}
                          >
                            {opt}
                          </SelectItem>
                        ))}
                      </Select>
                    </div>
                  );
                })}
              </div>

              {isSearching ? (
                <div className="flex justify-center py-2">
                  <Loading
                    size="sm"
                    label={t("select.autoLoading", { vehicle: `${state.year} ${state.make} ${state.model}`.trim() })}
                  />
                </div>
              ) : !state.selectedVehicle && !searchError ? (
                <p className="text-xs text-ink-subtle text-center">{t("select.readyHint")}</p>
              ) : null}

              {searchError && (
                <div role="alert" className="p-4 bg-rose-50 dark:bg-rose-950/60 border border-rose-400 dark:border-rose-700 rounded-xl text-rose-800 dark:text-rose-200 text-sm font-medium text-center">
                  {searchError}
                </div>
              )}
            </CardBody>
          </Card>
        )}

        {activeTab === "autocomplete" && (
          <AutoCompleteSearch
            key={quickSeedKey}
            externalVehicle={quickVehicle}
            catalogOverview={catalogOverview}
            onVehicleSelected={handleQuickVehicleSelected}
          />
        )}
        {activeTab === "vin" && <VinSearch onVehicleSelected={recordRecent} />}
        {activeTab === "trailer" && <TrailerWeightTab />}

        {activeTab === "dropdown" && state.selectedVehicle && (
          <div className="mt-6">
            <TowingTable vehicle={state.selectedVehicle} />
          </div>
        )}
      </div>
    </VehicleContext.Provider>
  );
}
