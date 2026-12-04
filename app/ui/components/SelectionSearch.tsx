"use client";
import React, { useEffect, useReducer, createContext, useState } from "react";
import dynamic from "next/dynamic";
import { fetchTrims, processingVehicles, fetchingVehicle } from "@/app/lib/utils/VehicleUtils";
import { Button, Select, SelectItem, Chip, Tabs, Tab, Card, CardBody } from "@heroui/react";
import { CheckIcon } from "./CheckIcon";
import { Vehicles, VehicleContextType, State, Action } from "@/app/lib/Types";
import Loading from "./Loading";
import { DARK_SELECT_CLASSES } from "../primitives/TelemetryPrimitives";
import { useLocale, type MessageKey } from "@/app/lib/i18n";

const TowingTable = dynamic(() => import("./TowingTables"));
const VinSearch = dynamic(() => import("./VinSearch"));
const AutoCompleteSearch = dynamic(() => import("./AutoComplete"));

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

const LOOKUP_TABS: { key: string; icon: string; labelKey: MessageKey }[] = [
  { key: "dropdown", icon: "🚗", labelKey: "tab.dropdown" },
  { key: "autocomplete", icon: "⚡", labelKey: "tab.autocomplete" },
  { key: "vin", icon: "📋", labelKey: "tab.vin" },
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
  const [activeTab, setActiveTab] = useState("dropdown");
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);

  useEffect(() => {
    let alive = true;
    (async () => {
      dispatch({ type: "SET_LOADING", payload: true });
      try {
        const result = await fetchTrims();
        if (!alive) return;
        dispatch({ type: "SET_DATA", payload: result });
        if (typeof window !== "undefined") {
          const p = new URLSearchParams(window.location.search);
          const [qYear, qMake, qModel, qTrim] = [p.get("year"), p.get("make"), p.get("model"), p.get("trim") || ""];
          if (qYear && qMake && qModel && result.makeMap?.[qYear]) {
            dispatch({ type: "SET_YEAR", payload: qYear });
            dispatch({ type: "SET_MAKE_OPTIONS", payload: Array.from(result.makeMap[qYear] || []) });
            if (result.modelMap?.[qYear]?.[qMake]) {
              dispatch({ type: "SET_MAKE", payload: qMake });
              dispatch({ type: "SET_MODEL_OPTIONS", payload: Array.from(result.modelMap[qYear][qMake] || []) });
              if (result.trimOptionsMap?.[qYear]?.[qMake]?.[qModel]) {
                const trims = Array.from(result.trimOptionsMap[qYear][qMake][qModel] || []);
                dispatch({ type: "SET_MODEL", payload: qModel });
                dispatch({ type: "SET_TRIM_OPTIONS", payload: trims });
                if (qTrim && trims.includes(qTrim)) dispatch({ type: "SET_TRIM", payload: qTrim });
                fetchingVehicle({ Year: parseInt(qYear, 10), Make: qMake, Model: qModel, Trim: qTrim ? [{ TrimName: qTrim }] : [] }).then((fetched) => {
                  if (alive && fetched?.length) dispatch({ type: "SET_SELECTED_VEHICLE", payload: fetched[0] });
                });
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

  const handleTrimChange = (t: string) => {
    dispatch({ type: "SET_TRIM", payload: t });
    dispatch({ type: "SET_TRIM_INDEX", payload: Math.max(0, state.trimOptions.indexOf(t)) });
    resetDownstream("trim");
  };

  const handleSearch = async () => {
    if (!state.year || !state.make || !state.model) return;
    setIsSearching(true);
    setSearchError(null);
    try {
      const result: Vehicles[] = await fetchingVehicle({
        Year: parseInt(state.year, 10),
        Make: state.make,
        Model: state.model,
        Trim: state.trim ? [{ TrimName: state.trim }] : [],
      });
      if (result?.[0]?.Trim?.length) {
        dispatch({ type: "SET_SELECTED_VEHICLE", payload: result[0] });
        if (typeof window !== "undefined") {
          const p = new URLSearchParams({ year: state.year, make: state.make, model: state.model });
          if (state.trim) p.set("trim", state.trim);
          window.history.replaceState({}, "", `${window.location.pathname}?${p.toString()}`);
        }
      } else {
        setSearchError(t("select.noSpecsFound", { vehicle: `${state.year} ${state.make} ${state.model} ${state.trim || ""}`.trim() }));
      }
    } catch {
      setSearchError(t("select.fetchFailed"));
    } finally {
      setIsSearching(false);
    }
  };

  const renderValue = (items: any) => (
    <div className="overflow-hidden flex flex-wrap gap-1">
      {items.map((item: any) => (
        <Chip startContent={<CheckIcon size={16} />} color="success" variant="flat" key={item.key} size="sm" className="font-semibold text-emerald-700 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-500/50">
          {item.textValue}
        </Chip>
      ))}
    </div>
  );

  if (state.loading) {
    return (
      <div className="py-12">
        <Loading />
        <p className="text-center text-sm text-ink-muted mt-4 animate-pulse">{t("select.loadingCatalog")}</p>
      </div>
    );
  }

  const availableYears = Object.keys(state.data?.makeMap || {}).sort((a, b) => Number(b) - Number(a));
  const steps = [
    { label: t("select.year"), chipEmpty: t("select.year"), placeholder: t("select.pickYear"), value: state.year, options: availableYears, disabled: false, onChange: handleYearChange },
    { label: t("select.make"), chipEmpty: t("select.make"), placeholder: t("select.pickMake"), value: state.make, options: state.makeOptions, disabled: !state.year || !state.makeOptions.length, onChange: handleMakeChange },
    { label: t("select.model"), chipEmpty: t("select.model"), placeholder: t("select.pickModel"), value: state.model, options: state.modelOptions, disabled: !state.make || !state.modelOptions.length, onChange: handleModelChange },
    { label: t("select.trim"), chipEmpty: t("select.trimOpt"), placeholder: t("select.pickTrim"), value: state.trim, options: state.trimOptions, disabled: !state.model || !state.trimOptions.length, onChange: handleTrimChange },
  ];

  return (
    <VehicleContext.Provider value={{ state, dispatch }}>
      <div className="w-full max-w-4xl mx-auto px-4 mb-8">
        <div className="flex justify-center mb-6">
          <Tabs selectedKey={activeTab} onSelectionChange={(key) => setActiveTab(String(key))} variant="solid" color="primary" size="lg" radius="full" className="shadow-xl">
            {LOOKUP_TABS.map((tab) => (
              <Tab key={tab.key} title={<div className="flex items-center gap-2"><span>{tab.icon}</span><span>{t(tab.labelKey)}</span></div>} />
            ))}
          </Tabs>
        </div>

        {activeTab === "dropdown" && (
          <Card className="bg-surface/80 border border-edge shadow-2xl backdrop-blur-md p-4 sm:p-6 mb-8">
            <CardBody className="gap-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-ink flex items-center gap-2"><span>🚗</span> {t("select.title")}</h2>
                <p className="text-sm text-ink-muted mt-1">{t("select.subtitle")}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pb-2 border-b border-edge text-xs">
                <span className="text-ink-muted font-semibold mr-1">{t("select.steps")}</span>
                {steps.map((s, idx) => (
                  <React.Fragment key={s.label}>
                    {idx > 0 && <span className="text-ink-subtle font-bold">→</span>}
                    <Chip size="sm" variant={s.value ? "solid" : "bordered"} color={s.value ? "success" : "default"} className="font-medium">
                      {s.value ? `${s.label.split(" /")[0]}: ${s.value}` : s.chipEmpty}
                    </Chip>
                  </React.Fragment>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {steps.map((s) => (
                  <Select
                    key={s.label}
                    isRequired
                    label={s.label}
                    placeholder={s.placeholder}
                    variant="bordered"
                    color="primary"
                    selectedKeys={s.value ? [s.value] : []}
                    onChange={(e) => s.onChange(e.target.value)}
                    isDisabled={s.disabled}
                    renderValue={renderValue}
                    classNames={DARK_SELECT_CLASSES}
                  >
                    {s.options.map((opt) => (
                      <SelectItem key={opt} value={opt} textValue={opt} className="text-ink data-[hover=true]:bg-surface-raised data-[hover=true]:text-ink font-medium">
                        {opt}
                      </SelectItem>
                    ))}
                  </Select>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <Button color="primary" isDisabled={!state.year || !state.make || !state.model || isSearching} isLoading={isSearching} className="flex-1 font-bold text-base py-6 tracking-wide shadow-lg" size="lg" variant="shadow" onPress={handleSearch}>
                  {t("select.submit")}
                </Button>
                {(state.year || state.make || state.model || state.trim || state.selectedVehicle) && (
                  <Button
                    color="default"
                    variant="flat"
                    size="lg"
                    className="font-medium text-ink-muted hover:text-ink py-6 bg-surface-raised border border-edge-strong hover:bg-surface-raised"
                    onPress={() => {
                      handleYearChange("");
                      if (typeof window !== "undefined") window.history.replaceState({}, "", window.location.pathname);
                    }}
                  >
                    {t("select.clear")}
                  </Button>
                )}
              </div>

              {searchError && <div className="p-4 bg-danger-900/30 border border-danger-700/50 rounded-xl text-danger-300 text-sm text-center">{searchError}</div>}
            </CardBody>
          </Card>
        )}

        {activeTab === "autocomplete" && <AutoCompleteSearch />}
        {activeTab === "vin" && <VinSearch />}
      </div>

      {activeTab === "dropdown" && state.selectedVehicle && <TowingTable vehicle={state.selectedVehicle} />}
    </VehicleContext.Provider>
  );
}
