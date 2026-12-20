"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import dynamic from "next/dynamic";
import toast from "react-hot-toast";
import type { Trim, Vehicles } from "@/app/lib/Types";
import { useLocale } from "@/app/lib/i18n";

const VehicleCompare = dynamic(() => import("./VehicleCompare"));

interface CompareContextValue {
  compareList: Vehicles[];
  addToCompare: (vehicle: Vehicles, activeTrim?: Trim | null) => void;
  openCompare: () => void;
  removeVehicle: (index: number) => void;
  clearCompare: () => void;
}

const CompareContext = createContext<CompareContextValue>({
  compareList: [],
  addToCompare: () => {},
  openCompare: () => {},
  removeVehicle: () => {},
  clearCompare: () => {},
});

export function useCompare() {
  return useContext(CompareContext);
}

/**
 * Persistent app-level comparison drawer provider so pinned vehicles survive
 * vehicle switches, Quick Search typing, VIN decodes, and tab changes.
 */
export function CompareProvider({ children }: { children: React.ReactNode }) {
  const { t } = useLocale();
  const [compareList, setCompareList] = useState<Vehicles[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  const addToCompare = useCallback(
    (vehicle: Vehicles, activeTrim?: Trim | null) => {
      const normalized: Vehicles = activeTrim
        ? {
            ...vehicle,
            Trim: [
              activeTrim,
              ...(vehicle.Trim || []).filter((tr) => tr.TrimName !== activeTrim.TrimName),
            ],
          }
        : vehicle;
      const vehicleName = `${normalized.Year} ${normalized.Make} ${normalized.Model}`;

      setCompareList((prev) => {
        const existsIdx = prev.findIndex(
          (v) =>
            v.Year === normalized.Year &&
            v.Make.toLowerCase() === normalized.Make.toLowerCase() &&
            v.Model.toLowerCase() === normalized.Model.toLowerCase()
        );
        if (existsIdx >= 0) {
          const updated = prev.slice();
          updated[existsIdx] = normalized;
          return updated;
        }
        if (prev.length >= 3) {
          toast.error(t("table.compareLimitToast"), { id: "compare-limit" });
          return prev;
        }
        toast.success(t("table.compareAddedToast", { vehicle: vehicleName }), { id: "compare-add" });
        return [...prev, normalized];
      });
      setIsCompareOpen(true);
    },
    [t]
  );

  const removeVehicle = useCallback((index: number) => {
    setCompareList((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (next.length === 0) setIsCompareOpen(false);
      return next;
    });
  }, []);

  const clearCompare = useCallback(() => {
    setCompareList([]);
    setIsCompareOpen(false);
  }, []);

  const openCompare = useCallback(() => setIsCompareOpen(true), []);

  return (
    <CompareContext.Provider
      value={{
        compareList,
        addToCompare,
        openCompare,
        removeVehicle,
        clearCompare,
      }}
    >
      {children}
      {isCompareOpen && compareList.length > 0 && (
        <VehicleCompare
          isOpen={isCompareOpen}
          onClose={() => setIsCompareOpen(false)}
          vehicles={compareList}
          onRemoveVehicle={removeVehicle}
          onClearAll={clearCompare}
        />
      )}
    </CompareContext.Provider>
  );
}
