"use client";
import React, { useState, useMemo, useEffect } from "react";
import dynamic from "next/dynamic";
import { Input, Card, CardBody, Chip, Button } from "@heroui/react";
import { Vehicles } from "@/app/lib/Types";
import { DARK_INPUT_CLASSES } from "../primitives/TelemetryPrimitives";
import { TowIcon, type TowIconName } from "../primitives/TowIcons";
import { useLocale, type MessageKey } from "@/app/lib/i18n";
import { matchesVehicleQuery, findBestVehicleMatch } from "@/app/lib/utils/SearchAliases";

const TowingTable = dynamic(() => import("./TowingTables"));

const CATEGORIES: { id: string; key: MessageKey; icon: TowIconName; filter?: string[] }[] = [
  { id: "all", key: "auto.cat.all", icon: "car" },
  { id: "trucks", key: "auto.cat.trucks", icon: "truck", filter: ["f-150", "f-250", "silverado", "ram", "tundra", "tacoma", "sierra", "colorado", "ranger", "maverick", "santa cruz", "cybertruck", "r1t", "titan", "frontier"] },
  { id: "suvs", key: "auto.cat.suvs", icon: "suv", filter: ["tahoe", "suburban", "traverse", "expedition", "explorer", "bronco", "yukon", "grand cherokee", "wagoneer", "telluride", "palisade", "ev9", "rav4", "cr-v", "highlander", "pilot", "4runner", "land cruiser", "sequoia", "durango", "defender", "gx 460", "gx 550", "lx 600", "cx-90", "g-class", "gls", "cayenne", "r1s", "mdx", "q7", "x5", "x7"] },
  { id: "compacts", key: "auto.cat.compacts", icon: "sedan", filter: ["corolla", "civic", "camry", "accord", "jetta", "golf", "impreza", "crosstrek", "wrx", "sentra", "elantra", "forte", "prius", "a4", "3 series", "mazda3", "v60", "s60"] },
  { id: "evs", key: "auto.cat.evs", icon: "bolt", filter: ["model 3", "model y", "model s", "model x", "cybertruck", "lightning", "rivian", "r1t", "r1s", "ev9", "mach-e", "hybrid", "powerboost", "phev"] },
];

// Lazy-loaded (~149 KB) so it stays out of the initial bundle; the SW caches the chunk for offline search.
let catalogPromise: Promise<Vehicles[]> | null = null;
const loadCatalog = () =>
  (catalogPromise ??= import("@/app/lib/data/vehicleData")
    .then((m) => m.SERVERLESS_VEHICLES)
    .catch((e) => ((catalogPromise = null), Promise.reject(e))));

const POPULAR = ["Ford F-150", "Chevy Tahoe", "Ram 1500", "Toyota Tundra", "Subaru Crosstrek", "Honda Civic", "Tesla Model Y"];

interface AutoCompleteSearchProps {
  externalVehicle?: Vehicles | null;
  onVehicleSelected?: (vehicle: Vehicles) => void;
}

export default function AutoCompleteSearch({
  externalVehicle = null,
  onVehicleSelected,
}: AutoCompleteSearchProps) {
  const { t } = useLocale();
  const [query, setQuery] = useState(() =>
    externalVehicle ? `${externalVehicle.Year} ${externalVehicle.Make} ${externalVehicle.Model}` : ""
  );
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicles | null>(externalVehicle);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [catalog, setCatalog] = useState<Vehicles[] | null>(null);
  const warm = () => loadCatalog().then(setCatalog).catch(() => setCatalog((c) => c ?? []));

  useEffect(() => {
    let alive = true;
    loadCatalog()
      .then((v) => alive && setCatalog(v))
      .catch(() => alive && setCatalog((c) => c ?? []));
    return () => {
      alive = false;
    };
  }, []);

  const selectVehicle = (v: Vehicles) => {
    setSelectedVehicle(v);
    setQuery(`${v.Year} ${v.Make} ${v.Model}`);
    onVehicleSelected?.(v);
  };

  const filteredVehicles = useMemo(() => {
    if (!catalog) return [];
    const cat = CATEGORIES.find((c) => c.id === selectedCategory);
    return catalog
      .filter((v) => {
        const hay = `${v.Year} ${v.Make} ${v.Model} ${v.Trim.map((tr) => tr.TrimName).join(" ")}`.toLowerCase();
        if (cat?.filter && !cat.filter.some((k) => hay.includes(k))) return false;
        return matchesVehicleQuery(v, query);
      })
      .slice(0, 8);
  }, [catalog, query, selectedCategory]);

  return (
    <div className="w-full">
      <Card className="bg-surface border border-edge shadow-md p-4 sm:p-6 rounded-2xl overflow-visible">
        <CardBody className="gap-5 overflow-visible">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-ink flex items-center gap-2.5">
              <TowIcon name="bolt" size={20} className="text-accent" />
              <span>{t("auto.title")}</span>
            </h2>
            <p className="text-sm text-ink-muted mt-1">
              {t("auto.subtitle")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 pb-2 border-b border-edge">
            <span className="text-xs text-ink-muted font-semibold mr-1">{t("auto.category")}</span>
            {CATEGORIES.map((cat) => (
              <Button
                key={cat.id}
                size="sm"
                radius="full"
                variant={selectedCategory === cat.id ? "solid" : "flat"}
                color={selectedCategory === cat.id ? "primary" : "default"}
                startContent={<TowIcon name={cat.icon} size={15} duotone={selectedCategory !== cat.id} />}
                className={`rounded-full text-xs h-8 px-3.5 font-semibold ${
                  selectedCategory === cat.id
                    ? "shadow-sm text-white dark:text-slate-950"
                    : "bg-surface-raised text-ink border border-edge-strong hover:border-primary"
                }`}
                onPress={() => { warm(); setSelectedCategory(cat.id); setSelectedVehicle(null); }}
              >
                {t(cat.key)}
              </Button>
            ))}
          </div>

          <div className="relative space-y-1.5">
            <label htmlFor="quick-search-input" className="block text-xs font-semibold text-ink-muted">
              {t("auto.label")}
            </label>
            <Input
              id="quick-search-input"
              type="text"
              aria-label={t("auto.label")}
              placeholder={t("auto.placeholder")}
              value={query}
              onFocus={warm}
              onChange={(e) => { setQuery(e.target.value); setSelectedVehicle(null); }}
              variant="bordered"
              color="primary"
              size="lg"
              radius="lg"
              isClearable
              onClear={() => { setQuery(""); setSelectedVehicle(null); }}
              startContent={<TowIcon name="search" size={16} className="text-ink-subtle" />}
              className="text-base"
              classNames={DARK_INPUT_CLASSES}
            />

            {(query.trim().length >= 2 || selectedCategory !== "all") && !selectedVehicle && (
              <div className="absolute top-full left-0 right-0 z-50 mt-1.5 bg-surface border border-edge-strong rounded-2xl shadow-lg overflow-hidden max-h-80 overflow-y-auto divide-y divide-edge">
                {catalog === null ? (
                  <div className="p-4 text-center text-sm text-ink-muted">{t("auto.loading")}</div>
                ) : !filteredVehicles.length ? (
                  <div className="p-4 text-center text-sm text-ink-muted">
                    {t("auto.empty", { q: query })}
                  </div>
                ) : (
                  filteredVehicles.map((v, idx) => (
                    <button
                      key={`${v.Year}-${v.Make}-${v.Model}-${idx}`}
                      onClick={() => selectVehicle(v)}
                      className="w-full text-left p-3.5 hover:bg-surface-raised transition-colors flex items-center justify-between gap-4 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-ink font-semibold text-base truncate">{v.Year} {v.Make} {v.Model}</p>
                        <p className="text-xs text-ink-muted">{t("auto.trims", { n: v.Trim.length })}</p>
                      </div>
                      <Chip color="primary" variant="flat" size="sm" className="font-bold shrink-0 rounded-full">
                        {t("auto.upTo", { lbs: Math.max(0, ...v.Trim.map((tr) => tr["Max Towing Capacity"] || 0)).toLocaleString() })}
                      </Chip>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-ink-muted">
            <span className="font-semibold">{t("auto.popular")}</span>
            {POPULAR.map((term) => (
              <Button
                key={term}
                size="sm"
                radius="full"
                variant="flat"
                className="rounded-full bg-surface-raised hover:border-primary text-ink border border-edge-strong text-xs h-8 px-3.5 font-medium"
                onPress={async () => {
                  setQuery(term);
                  const list = await loadCatalog().catch(() => [] as Vehicles[]);
                  setCatalog(list);
                  const matched = findBestVehicleMatch(list, term);
                  if (matched) {
                    selectVehicle(matched);
                  } else {
                    setSelectedVehicle(null);
                  }
                }}
              >
                {term}
              </Button>
            ))}
          </div>
        </CardBody>
      </Card>

      {selectedVehicle && <div className="mt-6"><TowingTable vehicle={selectedVehicle} /></div>}
    </div>
  );
}
