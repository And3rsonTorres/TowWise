"use client";

import React, { useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { Chip, Button } from "@heroui/react";
import { Vehicles, Trim } from "../../lib/Types";

const TrailerAdvisor = dynamic(() => import("./TrailerAdvisor"));
const TowReportModal = dynamic(() => import("./TowReportModal"));
const EvRangeAdvisor = dynamic(() => import("./EvRangeAdvisor"));
const VehicleCompare = dynamic(() => import("./VehicleCompare"));
const TowPackageWizard = dynamic(() => import("./TowPackageWizard"));
const CameraTowScanner = dynamic(() => import("./CameraTowScanner"));
import { StickerScanResult } from "../../lib/utils/OemTowCodes";
import { formatWeight } from "../primitives/hooks";
import { ChipTone } from "../primitives/TelemetryPrimitives";
import { useLocale, type MessageKey } from "@/app/lib/i18n";
import toast from "react-hot-toast";

const SPEC_KEY_MAP: Record<string, MessageKey> = {
  Engine: "table.spec.Engine",
  Transmission: "table.spec.Transmission",
  Drivetrain: "table.spec.Drivetrain",
  "Max Towing Capacity": "table.spec.MaxTowing",
  Notes: "table.spec.Notes",
};

const capacityBadgeColor = (lbs: number) =>
  lbs <= 2000 ? "bg-blue-600" : lbs <= 3500 ? "bg-emerald-600" : lbs <= 7500 ? "bg-teal-600" : lbs <= 10000 ? "bg-orange-600" : "bg-red-600";

const TowingTable: React.FC<{ vehicle: Vehicles }> = ({ vehicle }) => {
  const { t } = useLocale();
  const [unit, setUnit] = useState<"lbs" | "kg">("lbs");
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [compareList, setCompareList] = useState<Vehicles[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [isSingleScannerOpen, setIsSingleScannerOpen] = useState(false);
  const [resolvedCapacity, setResolvedCapacity] = useState<number | null>(null);
  const [scannedPayloadLbs, setScannedPayloadLbs] = useState<number | undefined>();

  const handleWizardResolved = useCallback((resolved: { activeCapacity: number; selectedTrim: Trim; scannedPayloadLbs?: number }) => {
    setResolvedCapacity(resolved.activeCapacity);
    if (resolved.scannedPayloadLbs) setScannedPayloadLbs(resolved.scannedPayloadLbs);
  }, []);

  if (!vehicle || !Array.isArray(vehicle.Trim) || !vehicle.Trim.length) {
    return (
      <div className="text-center p-8 bg-surface/80 rounded-xl max-w-xl mx-auto border border-edge text-ink-muted">
        {t("table.noTrims")}
      </div>
    );
  }

  const vehicleName = `${vehicle.Year} ${vehicle.Make} ${vehicle.Model}`;
  const hasMultiplePackages = vehicle.Trim.length > 1;
  const maxCapacityInTrims = Math.max(0, ...vehicle.Trim.map((tr) => Number(tr["Max Towing Capacity"]) || 0));
  const activeCapacity = hasMultiplePackages && resolvedCapacity !== null ? resolvedCapacity : maxCapacityInTrims;

  const handleShareLink = () => {
    if (typeof window === "undefined") return;
    const trimName = vehicle.Trim[0]?.TrimName || "";
    const url = `${window.location.origin}/?year=${vehicle.Year}&make=${encodeURIComponent(vehicle.Make)}&model=${encodeURIComponent(vehicle.Model)}${trimName ? `&trim=${encodeURIComponent(trimName)}` : ""}`;
    navigator.clipboard.writeText(url);
    toast.success(t("table.shareToast"), { id: "share-link" });
  };

  const handleAddToCompare = () => {
    if (compareList.length >= 3) {
      toast.error(t("table.compareLimitToast"), { id: "compare-limit" });
      return setIsCompareOpen(true);
    }
    if (!compareList.some((v) => v.Year === vehicle.Year && v.Make === vehicle.Make && v.Model === vehicle.Model)) {
      setCompareList((prev) => [...prev, vehicle]);
      toast.success(t("table.compareAddedToast", { vehicle: vehicleName }), { id: "compare-add" });
    }
    setIsCompareOpen(true);
  };

  const toolbarActions: { id: string; label: string; icon: string; color: ChipTone; onPress: () => void }[] = [
    { id: "share", label: t("table.share"), icon: "🔗", color: "primary", onPress: handleShareLink },
    { id: "cert", label: t("table.exportCert"), icon: "📄", color: "success", onPress: () => setIsReportOpen(true) },
    { id: "cmp", label: t("table.compareCount", { n: compareList.length }), icon: "⚖️", color: "warning", onPress: handleAddToCompare },
  ];

  return (
    <div className="w-full max-w-4xl mx-auto px-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 bg-surface/80 p-2 rounded-xl border border-edge">
        <div className="flex flex-wrap items-center gap-2">
          {toolbarActions.map((a) => (
            <Button key={a.id} size="sm" variant="flat" color={a.color} onPress={a.onPress} className="text-xs font-semibold" startContent={<span>{a.icon}</span>}>
              {a.label}
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-1 bg-surface-deep/60 p-1 rounded-lg border border-edge text-xs">
          {(["lbs", "kg"] as const).map((u) => (
            <Button key={u} size="sm" variant={unit === u ? "solid" : "light"} color={unit === u ? "primary" : "default"} onPress={() => setUnit(u)} className="h-7 text-xs font-semibold uppercase">
              {u}
            </Button>
          ))}
        </div>
      </div>

      {hasMultiplePackages ? (
        <TowPackageWizard vehicle={vehicle} unit={unit} onResolvedChange={handleWizardResolved} />
      ) : (
        vehicle.Trim.map((trim, trimIdx) => {
          const { TrimName, _id, ...rest } = trim;
          const entries = Object.entries(rest).filter(([, v]) => v !== null && v !== undefined && v !== "");
          if (!entries.length && !TrimName) return null;
          const uniqueKey = _id || `${vehicleName}-${TrimName}-${trimIdx}`;

          return (
            <div
              key={uniqueKey}
              style={{ animationDelay: `${trimIdx * 100}ms` }}
              className="tw-card-enter shadow-2xl bg-surface/90 border border-edge flex flex-col justify-center items-center rounded-2xl p-6 sm:p-8 my-6 mx-auto backdrop-blur-md"
            >
              <div className="text-center w-full mb-6">
                <span className="text-xs uppercase tracking-widest text-primary font-bold">{t("table.specsEyebrow")}</span>
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-ink mt-1">{vehicleName}</h1>
                <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
                  <h2 className="text-lg sm:text-xl font-semibold text-teal-700 dark:text-teal-300 px-4 py-1 bg-teal-500/15 rounded-full border border-teal-500/35">{TrimName}</h2>
                  <Button size="sm" color="secondary" variant="flat" onPress={() => setIsSingleScannerOpen(true)} className="text-xs font-semibold">
                    📷 {t("table.scanStickerV3")}
                  </Button>
                </div>
              </div>

              <div tabIndex={0} role="region" aria-label={`${vehicleName} ${TrimName} ${t("table.specsEyebrow")}`} className="w-full overflow-x-auto rounded-xl border border-edge focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                <table className="w-full text-left border-collapse">
                  <caption className="sr-only">{vehicleName} {TrimName} {t("table.specsEyebrow")}</caption>
                  <tbody>
                    {entries.map(([key, value], index) => {
                      const displayKey = SPEC_KEY_MAP[key] ? t(SPEC_KEY_MAP[key]) : key;
                      return (
                        <tr key={`${uniqueKey}-${key}`} className={index % 2 === 0 ? "bg-surface-raised/40" : "bg-surface-raised/20"}>
                          <th scope="row" className="w-1/3 px-4 py-3.5 text-xs sm:text-sm md:text-base font-semibold text-ink-muted border-b border-edge/60">
                            <Chip size="sm" variant="flat" color="default" className="text-xs font-semibold bg-surface-raised text-ink-muted border border-edge-strong/60">{displayKey}</Chip>
                          </th>
                          <td className="w-2/3 px-4 py-3.5 text-xs sm:text-sm md:text-base text-ink border-b border-edge/60">
                            {key === "Max Towing Capacity" ? (
                              <div className="flex items-center gap-3">
                                <span className={`px-3 py-1 rounded-full font-extrabold text-sm sm:text-base tracking-wide shadow-md text-ink ${capacityBadgeColor(Number(value) || 0)}`}>
                                  {formatWeight(Number(value) || 0, unit)}
                                </span>
                                <span className="text-xs text-ink-muted hidden sm:inline font-medium">{t("table.gtwUnit")}</span>
                              </div>
                            ) : key === "Notes" ? (
                              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed max-w-prose">{String(value)}</p>
                            ) : (
                              <span className="text-ink-muted">{String(value)}</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 pt-3 border-t border-edge/80 w-full text-center">
                <a href="#feedback-section" className="text-xs text-ink-muted hover:text-blue-700 dark:text-blue-400 font-medium transition-colors inline-flex items-center gap-1">
                  💬 {t("table.feedbackPrompt", { vehicle: vehicleName })}
                </a>
              </div>
            </div>
          );
        })
      )}

      <EvRangeAdvisor vehicleModel={`${vehicle.Make} ${vehicle.Model}`} engineDesc={vehicle.Trim[0]?.Engine} notes={vehicle.Trim[0]?.Notes} trailerWeight={Math.round(activeCapacity * 0.7)} />

      {activeCapacity > 0 && <TrailerAdvisor maxTowingCapacity={activeCapacity} vehicleName={vehicleName} scannedPayloadLbs={scannedPayloadLbs} />}

      {isSingleScannerOpen && (
        <CameraTowScanner
          isOpen={isSingleScannerOpen}
          onClose={() => setIsSingleScannerOpen(false)}
          vehicleLabel={vehicleName}
          onScanApplied={(res: StickerScanResult) => {
            if (res.payloadLbs) {
              setScannedPayloadLbs(res.payloadLbs);
              toast.success(t("table.payloadSyncedToast", { lbs: res.payloadLbs.toLocaleString() }));
            } else {
              toast.success(res.summary);
            }
          }}
        />
      )}

      {isReportOpen && (
        <TowReportModal isOpen={isReportOpen} onClose={() => setIsReportOpen(false)} vehicle={vehicle} trailerWeight={Math.round(activeCapacity * 0.7)} />
      )}
      {isCompareOpen && (
        <VehicleCompare isOpen={isCompareOpen} onClose={() => setIsCompareOpen(false)} vehicles={compareList} onRemoveVehicle={(i) => setCompareList((p) => p.filter((_, idx) => idx !== i))} onClearAll={() => setCompareList([])} />
      )}
    </div>
  );
};

export default TowingTable;
