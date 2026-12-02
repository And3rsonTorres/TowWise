"use client";
import React, { useState, useMemo, useEffect } from "react";
import { Input, Card, CardBody, Chip, Button } from "@heroui/react";
import { Vehicles } from "@/app/lib/Types";
import TowingTable from "./TowingTables";
import { DARK_INPUT_CLASSES } from "../primitives/TelemetryPrimitives";

const CATEGORIES = [
  { id: "all", label: "All Vehicles", icon: "🚗" },
  { id: "trucks", label: "Trucks", icon: "🛻", filter: ["f-150", "silverado", "ram", "tundra", "tacoma", "sierra", "colorado", "ranger", "titan", "frontier"] },
  { id: "suvs", label: "SUVs & Crossovers", icon: "🚙", filter: ["tahoe", "suburban", "expedition", "explorer", "yukon", "grand cherokee", "telluride", "palisade", "rav4", "cr-v", "highlander", "pilot", "4runner", "durango"] },
  { id: "compacts", label: "Sedans & Small Cars", icon: "🚘", filter: ["corolla", "civic", "camry", "accord", "jetta", "golf", "impreza", "crosstrek", "sentra", "elantra", "forte", "prius"] },
  { id: "evs", label: "EVs & Hybrids", icon: "⚡", filter: ["model 3", "model y", "model s", "model x", "lightning", "rivian", "mach-e", "hybrid", "powerboost", "phev"] },
];

// Lazy-loaded (~149 KB) so it stays out of the initial bundle; the SW caches the chunk for offline search.
let catalogPromise: Promise<Vehicles[]> | null = null;
const loadCatalog = () =>
  (catalogPromise ??= import("@/app/lib/data/vehicleData")
    .then((m) => m.SERVERLESS_VEHICLES)
    .catch((e) => ((catalogPromise = null), Promise.reject(e))));

const POPULAR = ["Ford F-150", "Chevy Tahoe", "Ram 1500", "Toyota Tundra", "Subaru Outback", "Honda Civic", "Tesla Model Y"];

export default function AutoCompleteSearch() {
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
      <Card className="bg-surface/80 border border-edge shadow-2xl backdrop-blur-md p-4 sm:p-6">
        <CardBody className="gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-ink flex items-center gap-2"><span>⚡</span> Instant Vehicle Search</h2>
            <p className="text-sm text-ink-muted mt-1">
              Start typing your vehicle&apos;s year, make, or model, or select a category below to quickly discover towing specifications.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 pb-1 border-b border-edge/80">
            <span className="text-xs text-ink-muted font-semibold mr-1">Category:</span>
            {CATEGORIES.map((cat) => (
              <Button
                key={cat.id}
                size="sm"
                variant={selectedCategory === cat.id ? "solid" : "flat"}
                color={selectedCategory === cat.id ? "primary" : "default"}
                className={`text-xs h-7 rounded-full font-medium ${selectedCategory === cat.id ? "font-bold shadow" : "bg-surface-raised text-ink-muted hover:text-ink border border-edge-strong"}`}
                onPress={() => { warm(); setSelectedCategory(cat.id); setSelectedVehicle(null); }}
              >
                {cat.icon} {cat.label}
              </Button>
            ))}
          </div>

          <div className="relative">
            <Input
              type="text"
              label="Search Vehicles"
              placeholder="e.g. 2024 Ford F-150, Tahoe, Ram 1500, Telluride, Civic..."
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
                  <div className="p-4 text-center text-sm text-ink-muted">Loading offline vehicle catalog…</div>
                ) : !filteredVehicles.length ? (
                  <div className="p-4 text-center text-sm text-ink-muted">
                    No matching vehicles found for &quot;{query}&quot;. Try checking your spelling or use the Dropdown Selector tab.
                  </div>
                ) : (
                  filteredVehicles.map((v, idx) => (
                    <button
                      key={`${v.Year}-${v.Make}-${v.Model}-${idx}`}
                      onClick={() => { setSelectedVehicle(v); setQuery(`${v.Year} ${v.Make} ${v.Model}`); }}
                      className="w-full text-left p-3.5 hover:bg-surface-raised/80 transition-colors flex items-center justify-between gap-4 cursor-pointer"
                    >
                      <div>
                        <p className="text-ink font-semibold text-base">{v.Year} {v.Make} {v.Model}</p>
                        <p className="text-xs text-ink-muted">{v.Trim.length} trim configuration{v.Trim.length > 1 ? "s" : ""} available</p>
                      </div>
                      <Chip color="primary" variant="flat" size="sm" className="font-bold">
                        Up to {Math.max(0, ...v.Trim.map((t) => t["Max Towing Capacity"] || 0)).toLocaleString()} lbs
                      </Chip>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-ink-muted">
            <span className="font-semibold">Popular:</span>
            {POPULAR.map((term) => (
              <Button
                key={term}
                size="sm"
                variant="flat"
                className="bg-surface-raised/90 hover:bg-surface-raised text-ink-muted border border-edge-strong text-xs h-7"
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
