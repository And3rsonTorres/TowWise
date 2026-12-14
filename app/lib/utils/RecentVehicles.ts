import { Vehicles } from "../Types";

export interface RecentVehicleEntry {
  Year: number;
  Make: string;
  Model: string;
  maxTowLbs: number;
}

const STORAGE_KEY = "towwise.recentVehicles.v1";
const MAX_RECENT = 4;

export function toRecentVehicleEntry(vehicle: Vehicles): RecentVehicleEntry {
  const maxTowLbs = Math.max(
    0,
    ...(Array.isArray(vehicle.Trim)
      ? vehicle.Trim.map((tr) => Number(tr["Max Towing Capacity"]) || 0)
      : [0])
  );
  return {
    Year: Number(vehicle.Year),
    Make: String(vehicle.Make).trim(),
    Model: String(vehicle.Model).trim(),
    maxTowLbs,
  };
}

export function upsertRecentVehicle(
  list: RecentVehicleEntry[],
  entry: RecentVehicleEntry,
  limit = MAX_RECENT
): RecentVehicleEntry[] {
  if (!entry.Year || !entry.Make || !entry.Model) return list;
  const key = `${entry.Year}|${entry.Make.toLowerCase()}|${entry.Model.toLowerCase()}`;
  const filtered = list.filter(
    (item) => `${item.Year}|${item.Make.toLowerCase()}|${item.Model.toLowerCase()}` !== key
  );
  return [entry, ...filtered].slice(0, Math.max(1, limit));
}

const RECENT_EVENT = "towwise:recent-vehicles-changed";
const EMPTY_RECENT: RecentVehicleEntry[] = [];
let cachedRaw: string | null | undefined;
let cachedSnapshot: RecentVehicleEntry[] = EMPTY_RECENT;

export function getServerRecentVehiclesSnapshot(): RecentVehicleEntry[] {
  return EMPTY_RECENT;
}

export function getRecentVehiclesSnapshot(): RecentVehicleEntry[] {
  if (typeof window === "undefined") return EMPTY_RECENT;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedSnapshot;
    cachedRaw = raw;
    if (!raw) {
      cachedSnapshot = EMPTY_RECENT;
      return cachedSnapshot;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedSnapshot = EMPTY_RECENT;
      return cachedSnapshot;
    }
    const valid = parsed
      .filter(
        (item): item is RecentVehicleEntry =>
          item &&
          typeof item.Year === "number" &&
          typeof item.Make === "string" &&
          typeof item.Model === "string"
      )
      .slice(0, MAX_RECENT);
    cachedSnapshot = valid.length ? valid : EMPTY_RECENT;
    return cachedSnapshot;
  } catch {
    return EMPTY_RECENT;
  }
}

export function subscribeRecentVehicles(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === STORAGE_KEY) onStoreChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(RECENT_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(RECENT_EVENT, onStoreChange);
  };
}

export function loadRecentVehicles(): RecentVehicleEntry[] {
  return getRecentVehiclesSnapshot();
}

export function saveRecentVehicle(vehicle: Vehicles): RecentVehicleEntry[] {
  const entry = toRecentVehicleEntry(vehicle);
  const next = upsertRecentVehicle(loadRecentVehicles(), entry);
  if (typeof window !== "undefined") {
    try {
      const serialized = JSON.stringify(next);
      window.localStorage.setItem(STORAGE_KEY, serialized);
      cachedRaw = serialized;
      cachedSnapshot = next;
      window.dispatchEvent(new Event(RECENT_EVENT));
    } catch {
      // Ignore storage quota or private-mode restrictions.
    }
  }
  return next;
}

export function clearRecentVehicles(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    cachedRaw = null;
    cachedSnapshot = EMPTY_RECENT;
    window.dispatchEvent(new Event(RECENT_EVENT));
  } catch {
    // Ignore storage access errors.
  }
}
