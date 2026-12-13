"use client";
import React, { useState, useMemo, useEffect } from "react";
import dynamic from "next/dynamic";
import { Input, Card, CardBody, Chip, Button } from "@heroui/react";
import { Vehicles } from "@/app/lib/Types";
import { DARK_INPUT_CLASSES } from "../primitives/TelemetryPrimitives";
import { useLocale, type MessageKey } from "@/app/lib/i18n";

const TowingTable = dynamic(() => import("./TowingTables"));

const CATEGORIES: { id: string; key: MessageKey; icon: string; filter?: string[] }[] = [
  { id: "all", key: "auto.cat.all", icon: "🚗" },
  { id: "trucks", key: "auto.cat.trucks", icon: "🛻", filter: ["f-150", "silverado", "ram", "tundra", "tacoma", "sierra", "colorado", "ranger", "titan", "frontier"] },
  { id: "suvs", key: "auto.cat.suvs", icon: "🚙", filter: ["tahoe", "suburban", "expedition", "explorer", "yukon", "grand cherokee", "telluride", "palisade", "rav4", "cr-v", "highlander", "pilot", "4runner", "durango"] },
  { id: "compacts", key: "auto.cat.compacts", icon: "🚘", filter: ["corolla", "civic", "camry", "accord", "jetta", "golf", "impreza", "crosstrek", "sentra", "elantra", "forte", "prius"] },
  { id: "evs", key: "auto.cat.evs", icon: "⚡", filter: ["model 3", "model y", "model s", "model x", "lightning", "rivian", "mach-e", "hybrid", "powerboost", "phev"] },
];

// Lazy-loaded (~149 KB) so it stays out of the initial bundle; the SW caches the chunk for offline search.
let catalogPromise: Promise<Vehicles[]> | null = null;
const loadCatalog = () =>
  (catalogPromise ??= import("@/app/lib/data/vehicleData")
    .then((m) => m.SERVERLESS_VEHICLES)
    .catch((e) => ((catalogPromise = null), Promise.reject(e))));

const POPULAR = ["Ford F-150", "Chevy Tahoe", "Ram 1500", "Toyota Tundra", "Subaru Outback", "Honda Civic", "Tesla Model Y"];

export default function AutoCompleteSearch() {
  const { t } = useLocale();
  const [query, setQuery] = useState("");
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicles | null>(null);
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

  const filteredVehicles = useMemo(() => {
    if (!catalog) return [];
    const q = query.trim().toLowerCase();
    const cat = CATEGORIES.find((c) => c.id === selectedCategory);
    return catalog.filter((v) => {
      const hay = `${v.Year} ${v.Make} ${v.Model} ${v.Trim.map((t) => t.TrimName).join(" ")}`.toLowerCase();
      if (cat?.filter && !cat.filter.some((k) => hay.includes(k))) return false;
      return q.length < 2 || q.split(/\s+/).every((tok) => hay.includes(tok));
    }).slice(0, 8);
  }, [catalog, query, selectedCategory]);

  return (
    <div className="w-full max-w-4xl mx-auto px-4 mb-8">
      <Card className="bg-surface border border-edge shadow-2xl p-4 sm:p-6 rounded-2xl">
        <CardBody className="gap-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-ink flex items-center gap-2"><span>⚡</span> {t("auto.title")}</h2>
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
                className={`text-xs h-8 font-semibold ${selectedCategory === cat.id ? "shadow" : "bg-surface-raised text-ink border border-edge-strong hover:border-primary"}`}
                onPress={() => { warm(); setSelectedCategory(cat.id); setSelectedVehicle(null); }}
              >
                {cat.icon} {t(cat.key)}
              </Button>
            ))}
          </div>

          <div className="relative">
            <Input
              type="text"
              label={t("auto.label")}
              labelPlacement="outside"
              placeholder={t("auto.placeholder")}
              value={query}
              onFocus={warm}
              onChange={(e) => { setQuery(e.target.value); setSelectedVehicle(null); }}
              variant="bordered"
              color="primary"
              size="lg"
              isClearable
              onClear={() => { setQuery(""); setSelectedVehicle(null); }}
              className="text-base"
              classNames={DARK_INPUT_CLASSES}
            />

            {(query.length >= 2 || selectedCategory !== "all") && !selectedVehicle && (
              <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-surface border border-edge-strong rounded-xl shadow-2xl overflow-hidden max-h-80 overflow-y-auto divide-y divide-edge">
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
                      onClick={() => { setSelectedVehicle(v); setQuery(`${v.Year} ${v.Make} ${v.Model}`); }}
                      className="w-full text-left p-3.5 hover:bg-surface-raised transition-colors flex items-center justify-between gap-4 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-ink font-semibold text-base truncate">{v.Year} {v.Make} {v.Model}</p>
                        <p className="text-xs text-ink-muted">{t("auto.trims", { n: v.Trim.length })}</p>
                      </div>
                      <Chip color="primary" variant="flat" size="sm" className="font-bold shrink-0">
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
                radius="lg"
                variant="flat"
                className="bg-surface-raised hover:border-primary text-ink border border-edge-strong text-xs h-8 font-medium"
                onPress={async () => {
                  setQuery(term);
                  const list = await loadCatalog().catch(() => [] as Vehicles[]);
                  setCatalog(list);
                  const matched = list.find((v) => `${v.Make} ${v.Model}`.toLowerCase() === term.toLowerCase());
                  if (matched) setSelectedVehicle(matched);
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
