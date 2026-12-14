"use client";

import React, { useState, useCallback, useMemo } from "react";
import dynamic from "next/dynamic";
import { Button } from "@heroui/react";
import { Vehicles, Trim } from "../../lib/Types";
import { TowIcon, type TowIconName } from "../primitives/TowIcons";
import { getHitchClass } from "../../lib/utils/TowCalculations";
import { StickerScanResult } from "../../lib/utils/OemTowCodes";
import { formatWeight } from "../primitives/hooks";
import { ChipTone } from "../primitives/TelemetryPrimitives";
import { useLocale, type MessageKey } from "@/app/lib/i18n";
import { useContactModal } from "./ContactModalProvider";
import toast from "react-hot-toast";

const TrailerAdvisor = dynamic(() => import("./TrailerAdvisor"));
const TowReportModal = dynamic(() => import("./TowReportModal"));
const EvRangeAdvisor = dynamic(() => import("./EvRangeAdvisor"));
const VehicleCompare = dynamic(() => import("./VehicleCompare"));
const TowPackageWizard = dynamic(() => import("./TowPackageWizard"));
const CameraTowScanner = dynamic(() => import("./CameraTowScanner"));

const SPEC_KEY_MAP: Record<string, MessageKey> = {
  Engine: "table.spec.Engine",
  Transmission: "table.spec.Transmission",
  Drivetrain: "table.spec.Drivetrain",
  "Max Towing Capacity": "table.spec.MaxTowing",
  Notes: "table.spec.Notes",
};

const capacityBadgeColor = (lbs: number) =>
  lbs <= 2000 ? "bg-blue-700" : lbs <= 3500 ? "bg-emerald-700" : lbs <= 7500 ? "bg-teal-700" : lbs <= 10000 ? "bg-orange-700" : "bg-rose-700";

interface TowingTableContentProps {
  vehicle: Vehicles;
  unit: "lbs" | "kg";
  onUnitChange: (u: "lbs" | "kg") => void;
  compareList: Vehicles[];
  onAddToCompare: () => void;
}

const TowingTableContent: React.FC<TowingTableContentProps> = ({
  vehicle,
  unit,
  onUnitChange,
  compareList,
  onAddToCompare,
}) => {
  const { t } = useLocale();
  const { openContactModal } = useContactModal();
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [resolvedCapacity, setResolvedCapacity] = useState<number | null>(null);
  const [resolvedTrim, setResolvedTrim] = useState<Trim | null>(null);
  const [scannedPayloadLbs, setScannedPayloadLbs] = useState<number | undefined>();
  const [latestScan, setLatestScan] = useState<StickerScanResult | null>(null);

  const handleWizardResolved = useCallback((resolved: { activeCapacity: number; selectedTrim: Trim; scannedPayloadLbs?: number }) => {
    setResolvedCapacity(resolved.activeCapacity);
    setResolvedTrim(resolved.selectedTrim);
    if (resolved.scannedPayloadLbs) setScannedPayloadLbs(resolved.scannedPayloadLbs);
  }, []);

  const hasTrims = Boolean(vehicle && Array.isArray(vehicle.Trim) && vehicle.Trim.length);
  const hasMultiplePackages = hasTrims && vehicle.Trim.length > 1;
  const maxCapacityInTrims = useMemo(
    () => (hasTrims ? Math.max(0, ...vehicle.Trim.map((tr) => Number(tr["Max Towing Capacity"]) || 0)) : 0),
    [hasTrims, vehicle]
  );
  const activeCapacity = hasMultiplePackages && resolvedCapacity !== null ? resolvedCapacity : maxCapacityInTrims;
  const safe80Capacity = Math.round(activeCapacity * 0.8);
  const hitchInfo = useMemo(() => getHitchClass(activeCapacity), [activeCapacity]);

  if (!hasTrims) {
    return (
      <div className="text-center p-8 bg-surface rounded-2xl max-w-xl mx-auto border border-edge text-ink-muted shadow-sm">
        {t("table.noTrims")}
      </div>
    );
  }

  const vehicleName = `${vehicle.Year} ${vehicle.Make} ${vehicle.Model}`;
  const activeTrimName = (hasMultiplePackages ? resolvedTrim?.TrimName : vehicle.Trim[0]?.TrimName) || "";

  const handleShareLink = () => {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/?year=${vehicle.Year}&make=${encodeURIComponent(vehicle.Make)}&model=${encodeURIComponent(vehicle.Model)}${activeTrimName ? `&trim=${encodeURIComponent(activeTrimName)}` : ""}`;
    navigator.clipboard.writeText(url);
    toast.success(t("table.shareToast"), { id: "share-link" });
  };

  const utilityActions: { id: string; label: string; icon: TowIconName; color: ChipTone; onPress: () => void }[] = [
    { id: "cert", label: t("table.exportCert"), icon: "document", color: "success", onPress: () => setIsReportOpen(true) },
    { id: "cmp", label: t("table.compareCount", { n: compareList.length }), icon: "scale", color: "warning", onPress: onAddToCompare },
    { id: "share", label: t("table.share"), icon: "link", color: "primary", onPress: handleShareLink },
  ];

  return (
    <div className="w-full space-y-5">
      {/* Unified Vehicle Summary Header */}
      <section
        aria-label={vehicleName}
        className="tw-card-enter bg-surface border border-edge shadow-md rounded-2xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight leading-tight">
              {vehicleName}
            </h2>
            {activeTrimName && (
              <p className="inline-flex items-center gap-1.5 mt-2 text-xs sm:text-sm font-semibold text-accent px-3 py-1 bg-teal-50 dark:bg-teal-950/60 rounded-full border border-teal-400/80 dark:border-teal-700 max-w-full">
                <span className="truncate">{activeTrimName}</span>
              </p>
            )}
          </div>

          <div
            role="group"
            aria-label={t("result.unitToggleAria")}
            className="inline-flex items-center gap-1 bg-surface-deep p-1 rounded-full border border-edge text-xs self-start shrink-0"
          >
            {(["lbs", "kg"] as const).map((u) => (
              <Button
                key={u}
                size="sm"
                radius="full"
                variant={unit === u ? "solid" : "light"}
                color={unit === u ? "primary" : "default"}
                onPress={() => onUnitChange(u)}
                className={`rounded-full h-7 min-w-[44px] px-3 text-xs font-semibold uppercase ${
                  unit === u ? "text-white dark:text-slate-950" : "text-ink-muted"
                }`}
              >
                {u}
              </Button>
            ))}
          </div>
        </div>

        {/* At-a-Glance KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl p-3.5 bg-teal-50/70 dark:bg-teal-950/40 border border-teal-400/70 dark:border-teal-700">
            <span className="text-xs font-bold uppercase tracking-wider text-accent inline-flex items-center gap-1.5">
              <TowIcon name="shield" size={14} />
              <span>{t("result.safeLimitLabel")}</span>
            </span>
            <p className="text-2xl sm:text-3xl font-extrabold text-accent mt-1">
              {formatWeight(safe80Capacity, unit)}
            </p>
            <p className="text-xs text-ink-muted mt-0.5">{t("result.safeLimitSub")}</p>
          </div>

          <div className="rounded-xl p-3.5 bg-surface-deep border border-edge">
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted inline-flex items-center gap-1.5">
              <TowIcon name="scale" size={14} className="text-accent" />
              <span>{t("result.maxRatedLabel")}</span>
            </span>
            <p className="text-2xl sm:text-3xl font-extrabold text-ink mt-1">
              {formatWeight(activeCapacity, unit)}
            </p>
            <p className="text-xs text-ink-subtle mt-0.5">
              {hasMultiplePackages && activeCapacity < maxCapacityInTrims
                ? t("result.maxRatedSubRange", { max: formatWeight(maxCapacityInTrims, unit) })
                : t("result.maxRatedSubExact")}
            </p>
          </div>

          <div className="rounded-xl p-3.5 bg-surface-deep border border-edge">
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted inline-flex items-center gap-1.5">
              <TowIcon name="hitch" size={14} className="text-accent" />
              <span>{t("result.hitchClassLabel")}</span>
            </span>
            <p className="text-2xl sm:text-3xl font-extrabold text-ink mt-1">{hitchInfo.hitchClass}</p>
            <p className="text-xs text-ink-subtle mt-0.5 truncate">{hitchInfo.receiverSize}</p>
          </div>
        </div>

        {/* Inline Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-edge">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              radius="full"
              color="primary"
              variant="solid"
              startContent={<TowIcon name="camera" size={14} duotone={false} />}
              onPress={() => setIsScannerOpen(true)}
              className="rounded-full text-xs font-bold px-4 text-white dark:text-slate-950"
            >
              {t("table.scanStickerV3")}
            </Button>
            {utilityActions.map((a) => (
              <Button
                key={a.id}
                size="sm"
                radius="full"
                variant="flat"
                color={a.color}
                onPress={a.onPress}
                className="rounded-full text-xs font-semibold"
                startContent={<TowIcon name={a.icon} size={14} />}
              >
                {a.label}
              </Button>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              openContactModal({
                Year: vehicle.Year,
                Make: vehicle.Make,
                Model: vehicle.Model,
                Trim: activeTrimName || undefined,
              })
            }
            className="text-xs text-ink-muted hover:text-accent font-semibold transition-colors inline-flex items-center gap-1.5 underline-offset-2 hover:underline cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded px-1.5 py-1"
          >
            <TowIcon name="chat" size={14} className="text-accent" />
            <span>{t("result.reportSpec")}</span>
          </button>
        </div>
      </section>

      {hasMultiplePackages ? (
        <TowPackageWizard
          vehicle={vehicle}
          unit={unit}
          externalScan={latestScan}
          onResolvedChange={handleWizardResolved}
        />
      ) : (
        vehicle.Trim.map((trim, trimIdx) => {
          const { TrimName, _id, ...rest } = trim;
          const entries = Object.entries(rest).filter(([, v]) => v !== null && v !== undefined && v !== "");
          if (!entries.length && !TrimName) return null;
          const uniqueKey = _id || `${vehicleName}-${TrimName}-${trimIdx}`;

          return (
            <div
              key={uniqueKey}
              className="bg-surface border border-edge shadow-md rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base sm:text-lg font-bold text-ink">{t("table.specsEyebrow")}</h3>
                <span className="text-xs text-ink-subtle font-medium">{TrimName}</span>
              </div>

              <div tabIndex={0} role="region" aria-label={`${vehicleName} ${TrimName} ${t("table.specsEyebrow")}`} className="w-full overflow-x-auto rounded-xl border border-edge focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                <table className="w-full text-left border-collapse">
                  <caption className="sr-only">{vehicleName} {TrimName} {t("table.specsEyebrow")}</caption>
                  <tbody>
                    {entries.map(([key, value], index) => {
                      const displayKey = SPEC_KEY_MAP[key] ? t(SPEC_KEY_MAP[key]) : key;
                      return (
                        <tr key={`${uniqueKey}-${key}`} className={index % 2 === 0 ? "bg-surface" : "bg-surface-deep/60"}>
                          <th scope="row" className="w-1/3 px-4 py-3 text-xs sm:text-sm font-bold text-ink-muted bg-surface-deep border-b border-edge">
                            {displayKey}
                          </th>
                          <td className="w-2/3 px-4 py-3 text-xs sm:text-sm md:text-base text-ink border-b border-edge">
                            {key === "Max Towing Capacity" ? (
                              <div className="flex flex-wrap items-center gap-2.5">
                                <span className={`px-3.5 py-1 rounded-full font-extrabold text-sm sm:text-base tracking-wide shadow-sm text-white ${capacityBadgeColor(Number(value) || 0)}`}>
                                  {formatWeight(Number(value) || 0, unit)}
                                </span>
                                <span className="text-xs text-ink-subtle font-medium">{t("table.gtwUnit")}</span>
                              </div>
                            ) : key === "Notes" ? (
                              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed max-w-prose">{String(value)}</p>
                            ) : (
                              <span className="text-ink font-medium">{String(value)}</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })
      )}

      <EvRangeAdvisor vehicleModel={`${vehicle.Make} ${vehicle.Model}`} engineDesc={vehicle.Trim[0]?.Engine} notes={vehicle.Trim[0]?.Notes} trailerWeight={Math.round(activeCapacity * 0.7)} />

      {activeCapacity > 0 && <TrailerAdvisor maxTowingCapacity={activeCapacity} vehicleName={vehicleName} scannedPayloadLbs={scannedPayloadLbs} />}

      {isScannerOpen && (
        <CameraTowScanner
          isOpen={isScannerOpen}
          onClose={() => setIsScannerOpen(false)}
          vehicleLabel={vehicleName}
          onScanApplied={(res: StickerScanResult) => {
            setLatestScan(res);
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
    </div>
  );
};

const TowingTable: React.FC<{ vehicle: Vehicles }> = ({ vehicle }) => {
  const { t } = useLocale();
  const [unit, setUnit] = useState<"lbs" | "kg">("lbs");
  const [compareList, setCompareList] = useState<Vehicles[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  const vehicleName = `${vehicle.Year} ${vehicle.Make} ${vehicle.Model}`;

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

  return (
    <>
      <TowingTableContent
        key={`${vehicle.Year}-${vehicle.Make}-${vehicle.Model}`}
        vehicle={vehicle}
        unit={unit}
        onUnitChange={setUnit}
        compareList={compareList}
        onAddToCompare={handleAddToCompare}
      />
      {isCompareOpen && (
        <VehicleCompare
          isOpen={isCompareOpen}
          onClose={() => setIsCompareOpen(false)}
          vehicles={compareList}
          onRemoveVehicle={(i) => setCompareList((p) => p.filter((_, idx) => idx !== i))}
          onClearAll={() => setCompareList([])}
        />
      )}
    </>
  );
};

export default TowingTable;
