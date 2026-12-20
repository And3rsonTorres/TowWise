"use client";
import React, { useState, useMemo, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { Input, Card, CardBody, Chip, Button, Spinner } from "@heroui/react";
import { Vehicles } from "@/app/lib/Types";
import { DARK_INPUT_CLASSES } from "../primitives/TelemetryPrimitives";
import { TowIcon, type TowIconName } from "../primitives/TowIcons";
import { useLocale, type MessageKey } from "@/app/lib/i18n";
import { matchesVehicleQuery, findBestVehicleMatch } from "@/app/lib/utils/SearchAliases";
import { fetchingVehicle } from "@/app/lib/utils/VehicleUtils";

const TowingTable = dynamic(() => import("./TowingTables"));

const CATEGORIES: { id: string; key: MessageKey; icon: TowIconName; filter?: string[] }[] = [
  { id: "all", key: "auto.cat.all", icon: "car" },
  { id: "trucks", key: "auto.cat.trucks", icon: "truck", filter: ["f-150", "f-250", "f-350", "silverado", "ram", "tundra", "tacoma", "sierra", "colorado", "canyon", "ranger", "maverick", "santa cruz", "cybertruck", "r1t", "titan", "frontier", "ridgeline", "gladiator", "hummer ev"] },
  { id: "suvs", key: "auto.cat.suvs", icon: "suv", filter: ["tahoe", "suburban", "traverse", "expedition", "explorer", "bronco", "yukon", "grand cherokee", "wagoneer", "telluride", "palisade", "ev9", "rav4", "cr-v", "highlander", "pilot", "4runner", "land cruiser", "sequoia", "durango", "defender", "gx 460", "gx 550", "lx 600", "cx-90", "cx-5", "cx-9", "g-class", "gls", "gle", "cayenne", "r1s", "mdx", "q7", "x5", "x7", "escalade", "navigator", "armada", "enclave", "qx80", "outlander", "pacifica", "e-tron"] },
  { id: "compacts", key: "auto.cat.compacts", icon: "sedan", filter: ["corolla", "civic", "camry", "accord", "jetta", "golf", "impreza", "crosstrek", "wrx", "sentra", "elantra", "forte", "prius", "a4", "3 series", "mazda3", "v60", "s60"] },
  { id: "evs", key: "auto.cat.evs", icon: "bolt", filter: ["model 3", "model y", "model s", "model x", "cybertruck", "lightning", "rivian", "r1t", "r1s", "ev9", "mach-e", "silverado ev", "hummer ev", "e-tron", "hybrid", "powerboost", "phev", "4xe"] },
];

// Lazy-loaded (~149 KB) so it stays out of the initial bundle; the SW caches the chunk for offline search.
let catalogPromise: Promise<Vehicles[]> | null = null;
const loadCatalog = () =>
  (catalogPromise ??= import("@/app/lib/data/vehicleData")
    .then((m) => m.SERVERLESS_VEHICLES)
    .catch((e) => ((catalogPromise = null), Promise.reject(e))));

const POPULAR = ["Ford F-150", "Chevy Tahoe", "Ram 1500", "Toyota Tundra", "Subaru Crosstrek", "Honda Civic", "Tesla Model Y"];

const vehicleKey = (v: Pick<Vehicles, "Year" | "Make" | "Model">) =>
  `${v.Year}__${v.Make.toLowerCase()}__${v.Model.toLowerCase()}`;

const hasDetailedTrims = (v: Vehicles) =>
  Array.isArray(v.Trim) &&
  v.Trim.some((tr) => Boolean(tr.Engine || tr.Drivetrain || tr.Transmission));

interface AutoCompleteSearchProps {
  externalVehicle?: Vehicles | null;
  catalogOverview?: Vehicles[];
  onVehicleSelected?: (vehicle: Vehicles) => void;
}

export default function AutoCompleteSearch({
  externalVehicle = null,
  catalogOverview = [],
  onVehicleSelected,
}: AutoCompleteSearchProps) {
  const { t } = useLocale();
  const [query, setQuery] = useState(() =>
    externalVehicle ? `${externalVehicle.Year} ${externalVehicle.Make} ${externalVehicle.Model}` : ""
  );
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicles | null>(externalVehicle);
  const [isHydrating, setIsHydrating] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [embeddedCatalog, setEmbeddedCatalog] = useState<Vehicles[] | null>(null);
  const selectionReqRef = useRef(0);

  const warm = () =>
    loadCatalog()
      .then(setEmbeddedCatalog)
      .catch(() => setEmbeddedCatalog((c) => c ?? []));

  useEffect(() => {
    let alive = true;
    loadCatalog()
      .then((v) => alive && setEmbeddedCatalog(v))
      .catch(() => alive && setEmbeddedCatalog((c) => c ?? []));
    return () => {
      alive = false;
    };
  }, []);

  const embeddedByKey = useMemo(() => {
    const map = new Map<string, Vehicles>();
    for (const v of embeddedCatalog || []) {
      map.set(vehicleKey(v), v);
    }
    return map;
  }, [embeddedCatalog]);

  const catalog = useMemo<Vehicles[] | null>(() => {
    if (!catalogOverview.length && embeddedCatalog === null) return null;

    const merged = new Map<string, Vehicles>();

    // Prefer live /api/towing overview (covers all MongoDB brands/models) and enrich missing
    // capacity badges from the embedded offline catalog when available.
    for (const liveVehicle of catalogOverview) {
      if (!liveVehicle?.Year || !liveVehicle?.Make || !liveVehicle?.Model) continue;
      const key = vehicleKey(liveVehicle);
      const offline = embeddedByKey.get(key);
      const hasLiveCap = (liveVehicle.Trim || []).some(
        (tr) => typeof tr["Max Towing Capacity"] === "number"
      );
      merged.set(key, {
        ...liveVehicle,
        Trim: hasLiveCap || !offline ? liveVehicle.Trim || [] : offline.Trim,
      });
    }

    for (const offlineVehicle of embeddedCatalog || []) {
      const key = vehicleKey(offlineVehicle);
      if (!merged.has(key)) {
        merged.set(key, offlineVehicle);
      }
    }

    return Array.from(merged.values()).sort(
      (a, b) => b.Year - a.Year || a.Make.localeCompare(b.Make) || a.Model.localeCompare(b.Model)
    );
  }, [catalogOverview, embeddedCatalog, embeddedByKey]);

  const selectVehicle = async (v: Vehicles) => {
    const reqId = ++selectionReqRef.current;
    setQuery(`${v.Year} ${v.Make} ${v.Model}`);

    if (typeof window !== "undefined") {
      const p = new URLSearchParams({
        year: String(v.Year),
        make: v.Make,
        model: v.Model,
      });
      window.history.replaceState({}, "", `${window.location.pathname}?${p.toString()}`);
    }

    const offlineMatch = embeddedByKey.get(vehicleKey(v)) ?? (hasDetailedTrims(v) ? v : null);
    if (offlineMatch) {
      setSelectedVehicle(offlineMatch);
    } else {
      setSelectedVehicle(null);
      setIsHydrating(true);
    }

    try {
      const fetched = await fetchingVehicle({
        Year: v.Year,
        Make: v.Make,
        Model: v.Model,
        Trim: [],
      });
      if (reqId !== selectionReqRef.current) return;

      if (fetched?.[0]?.Trim?.length) {
        setSelectedVehicle(fetched[0]);
        onVehicleSelected?.(fetched[0]);
        return;
      }
    } catch {
      // Offline or transient network error — fall back cleanly to embedded vehicle specs.
    } finally {
      if (reqId === selectionReqRef.current) {
        setIsHydrating(false);
      }
    }

    if (reqId !== selectionReqRef.current) return;

    const fallback =
      offlineMatch ??
      (await loadCatalog()
        .then((list) => list.find((item) => vehicleKey(item) === vehicleKey(v)) ?? null)
        .catch(() => null)) ??
      v;

    if (reqId !== selectionReqRef.current) return;
    setSelectedVehicle(fallback);
    onVehicleSelected?.(fallback);
  };

  const filteredVehicles = useMemo(() => {
    if (!catalog) return [];
    const cat = CATEGORIES.find((c) => c.id === selectedCategory);
    return catalog
      .filter((v) => {
        const hay = `${v.Year} ${v.Make} ${v.Model} ${(v.Trim || []).map((tr) => tr.TrimName).join(" ")}`.toLowerCase();
        if (cat?.filter && !cat.filter.some((k) => hay.includes(k))) return false;
        return matchesVehicleQuery(v, query);
      })
      .slice(0, 10);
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

            {(query.trim().length >= 2 || selectedCategory !== "all") && !selectedVehicle && !isHydrating && (
              <div className="absolute top-full left-0 right-0 z-50 mt-1.5 bg-surface border border-edge-strong rounded-2xl shadow-lg overflow-hidden max-h-80 overflow-y-auto divide-y divide-edge">
                {catalog === null ? (
                  <div className="p-4 text-center text-sm text-ink-muted">{t("auto.loading")}</div>
                ) : !filteredVehicles.length ? (
                  <div className="p-4 text-center text-sm text-ink-muted">
                    {t("auto.empty", { q: query })}
                  </div>
                ) : (
                  filteredVehicles.map((v, idx) => {
                    const trims = v.Trim || [];
                    const hasCap = trims.some((tr) => typeof tr["Max Towing Capacity"] === "number");
                    const maxCap = Math.max(0, ...trims.map((tr) => tr["Max Towing Capacity"] || 0));
                    const label = `${v.Year} ${v.Make} ${v.Model}`;
                    return (
                      <button
                        key={`${v.Year}-${v.Make}-${v.Model}-${idx}`}
                        type="button"
                        aria-label={label}
                        onClick={() => selectVehicle(v)}
                        className="w-full text-left p-3.5 hover:bg-surface-raised transition-colors flex items-center justify-between gap-4 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
                      >
                        <div className="min-w-0">
                          <p className="text-ink font-semibold text-base truncate">{label}</p>
                          <p className="text-xs text-ink-muted">{t("auto.trims", { n: trims.length })}</p>
                        </div>
                        {hasCap && (
                          <Chip color="primary" variant="flat" size="sm" className="font-bold shrink-0 rounded-full">
                            {t("auto.upTo", { lbs: maxCap.toLocaleString() })}
                          </Chip>
                        )}
                      </button>
                    );
                  })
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
                  const pool = catalog && catalog.length > 0 ? catalog : await loadCatalog().catch(() => [] as Vehicles[]);
                  if (!embeddedCatalog) setEmbeddedCatalog(await loadCatalog().catch(() => [] as Vehicles[]));
                  const matched = findBestVehicleMatch(pool, term);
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

          {isHydrating && (
            <div role="status" aria-live="polite" className="flex items-center justify-center gap-2.5 py-2 text-sm text-ink-muted font-medium">
              <Spinner size="sm" color="primary" />
              <span>{t("select.autoLoading", { vehicle: query })}</span>
            </div>
          )}
        </CardBody>
      </Card>

      {selectedVehicle && <div className="mt-6"><TowingTable vehicle={selectedVehicle} /></div>}
    </div>
  );
}
