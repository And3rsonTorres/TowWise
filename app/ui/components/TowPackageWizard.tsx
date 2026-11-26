"use client";

import React, { useState, useMemo, useEffect } from "react";
import { Card, CardBody, Button, Chip } from "@heroui/react";
import { Vehicles, Trim } from "@/app/lib/Types";
import {
  simplifyVehicleTrims,
  WizardAnswers,
  QuestionDimension,
} from "@/app/lib/utils/TrimSimplifier";
import { StickerScanResult } from "@/app/lib/utils/OemTowCodes";
import CameraTowScanner from "./CameraTowScanner";
import QuickGuideButton from "./guides/QuickGuideModal";

interface TowPackageWizardProps {
  vehicle: Vehicles;
  unit: "lbs" | "kg";
  onResolvedChange?: (resolved: {
    activeCapacity: number;
    selectedTrim: Trim;
    scannedPayloadLbs?: number;
  }) => void;
}

const DIM_SHORT_LABELS: Record<QuestionDimension, string> = {
  drivetrain: "Drivetrain",
  engine: "Engine",
  cabBed: "Cab / Bed",
  towType: "Hitch Type",
  towPackage: "Tow Package",
  axleRatio: "Axle Ratio",
};

export default function TowPackageWizard({
  vehicle,
  unit,
  onResolvedChange,
}: TowPackageWizardProps) {
  const [answers, setAnswers] = useState<WizardAnswers>({});
  const [showAllTable, setShowAllTable] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [lastScan, setLastScan] = useState<StickerScanResult | null>(null);

  // Reset wizard when vehicle changes
  useEffect(() => {
    setAnswers({});
    setShowAllTable(false);
    setLastScan(null);
  }, [vehicle.Year, vehicle.Make, vehicle.Model]);

  const summary = useMemo(
    () => simplifyVehicleTrims(vehicle.Trim || [], answers),
    [vehicle.Trim, answers]
  );

  // Notify parent (TowingTables -> TrailerAdvisor) whenever resolved capacity changes
  useEffect(() => {
    if (!onResolvedChange || summary.matchingTrims.length === 0) return;
    // Use the conservative safe-default capacity when multiple trims remain,
    // or the exact match capacity when narrowed down.
    const conservativeTrim =
      summary.matchingTrims.toSorted((a, b) => a.capacity - b.capacity)[0]?.raw ||
      vehicle.Trim[0];
    onResolvedChange({
      activeCapacity: summary.conservativeMinCapacity,
      selectedTrim: conservativeTrim,
      scannedPayloadLbs: lastScan?.payloadLbs,
    });
  }, [
    summary.conservativeMinCapacity,
    summary.matchingTrims,
    lastScan?.payloadLbs,
    onResolvedChange,
    vehicle.Trim,
  ]);

  const formatWeight = (lbs: number) =>
    unit === "kg"
      ? `${Math.round(lbs * 0.453592).toLocaleString()} kg`
      : `${lbs.toLocaleString()} lbs`;

  const handleSelectOption = (dim: QuestionDimension, value: string) => {
    setAnswers((prev) => ({ ...prev, [dim]: value }));
  };

  const handleClearAnswer = (dim: QuestionDimension) => {
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[dim];
      return next;
    });
  };

  const handleScanApplied = (result: StickerScanResult) => {
    setLastScan(result);
    const autoAnswers: WizardAnswers = { ...answers };

    // Auto-match Axle Ratio if found in remaining options
    if (result.axleRatio) {
      const axleQ = summary.questions.find((q) => q.dimension === "axleRatio");
      const match = axleQ?.options.find((o) =>
        o.value.toLowerCase().includes(result.axleRatio!.toLowerCase())
      );
      if (match) autoAnswers.axleRatio = match.value;
    }

    // Auto-match Tow Package if found in remaining options
    if (result.towPackageName) {
      const pkgQ = summary.questions.find((q) => q.dimension === "towPackage");
      const hint = result.towPackageName.toLowerCase();
      const match = pkgQ?.options.find(
        (o) =>
          o.value.toLowerCase().includes(hint) ||
          (result.rpoCodes || []).some((code) =>
            o.value.toUpperCase().includes(code.toUpperCase())
          )
      );
      if (match) autoAnswers.towPackage = match.value;
    }

    setAnswers(autoAnswers);
  };

  const answeredEntries = Object.entries(answers) as [QuestionDimension, string][];

  return (
    <div className="space-y-4 my-5">
      {/* Adaptive Narrowing Wizard Card */}
      <Card className="bg-slate-900/90 border border-slate-700/80 shadow-2xl backdrop-blur-md">
        <CardBody className="gap-4 p-5 sm:p-6">
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Chip color="primary" variant="flat" size="sm" className="font-bold text-xs">
                  Smart Package Finder
                </Chip>
                <Chip
                  color={summary.isExactMatch ? "success" : "warning"}
                  variant="dot"
                  size="sm"
                  className="font-semibold text-xs"
                >
                  {summary.matchingTrims.length} of {summary.totalTrims} configs match
                </Chip>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-1.5">
                {vehicle.Year} {vehicle.Make} {vehicle.Model}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                color="secondary"
                variant="flat"
                onPress={() => setIsScannerOpen(true)}
                className="font-semibold text-xs"
              >
                📷 Scan Sticker / Hitch (V3)
              </Button>
              {answeredEntries.length > 0 && (
                <Button
                  size="sm"
                  variant="light"
                  color="default"
                  onPress={() => {
                    setAnswers({});
                    setLastScan(null);
                  }}
                  className="text-xs text-slate-300"
                >
                  Reset Filters
                </Button>
              )}
            </div>
          </div>

          {/* Active Camera Scan Banner */}
          {lastScan && (
            <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-700/60 text-xs text-emerald-200 flex flex-wrap items-center justify-between gap-2">
              <span>
                📷 <strong>V3 Scanner Applied:</strong> {lastScan.summary}
              </span>
              {lastScan.payloadLbs && (
                <Chip size="sm" color="success" variant="flat" className="font-bold">
                  Door-Jamb Payload Synced: {lastScan.payloadLbs.toLocaleString()} lbs
                </Chip>
              )}
            </div>
          )}

          {/* Answered Filter Breadcrumbs */}
          {answeredEntries.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {answeredEntries.map(([dim, val]) => (
                <Chip
                  key={dim}
                  size="sm"
                  variant="flat"
                  color={val === "unsure" ? "warning" : "primary"}
                  onClose={() => handleClearAnswer(dim)}
                  className="text-xs font-semibold"
                >
                  {DIM_SHORT_LABELS[dim]}: {val === "unsure" ? "Not sure (Safe range)" : val}
                </Chip>
              ))}
            </div>
          )}

          {/* Next Adaptive Question (Only shown while trims still differ!) */}
          {summary.nextQuestion && (
            <div className="p-4 rounded-xl bg-slate-950/75 border border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-white">
                    {summary.nextQuestion.label}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {summary.nextQuestion.helperText}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {summary.nextQuestion.isTechnical && (
                    <Button
                      size="sm"
                      color="secondary"
                      variant="bordered"
                      onPress={() => setIsScannerOpen(true)}
                      className="text-xs font-semibold h-7"
                    >
                      📷 Scan Sticker
                    </Button>
                  )}
                  <Button
                    size="sm"
                    color="warning"
                    variant="flat"
                    onPress={() =>
                      handleSelectOption(summary.nextQuestion!.dimension, "unsure")
                    }
                    className="text-xs font-semibold h-7"
                  >
                    I&apos;m not sure
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {summary.nextQuestion.options.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      handleSelectOption(summary.nextQuestion!.dimension, opt.value)
                    }
                    className="text-left p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 hover:border-sky-500 transition flex flex-col justify-between gap-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  >
                    <span className="text-xs sm:text-sm font-bold text-white leading-snug">
                      {opt.value}
                    </span>
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>
                        {opt.minCap === opt.maxCap
                          ? formatWeight(opt.maxCap)
                          : `${formatWeight(opt.minCap)} – ${formatWeight(opt.maxCap)}`}
                      </span>
                      <span>
                        {opt.count} {opt.count === 1 ? "spec" : "specs"}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Single Clean Summary Result Card */}
          <div className="p-4 sm:p-5 rounded-xl bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border border-slate-700/80 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              {/* Safe Default / Exact Limit */}
              <div>
                <span className="text-[11px] uppercase tracking-wider font-bold text-emerald-400 block">
                  {summary.isExactMatch
                    ? "✓ Exact Factory Towing Limit"
                    : "🛡️ Conservative Safe Default (Guaranteed Minimum)"}
                </span>
                <p className="text-3xl sm:text-4xl font-extrabold text-white mt-1">
                  {formatWeight(summary.conservativeMinCapacity)}
                </p>
              </div>

              {/* Potential Max with Tow Package (when range exists) */}
              {!summary.isExactMatch && (
                <div className="sm:border-l sm:border-slate-800 sm:pl-4">
                  <span className="text-[11px] uppercase tracking-wider font-bold text-teal-400 block">
                    Potential Max with Factory Tow Package
                  </span>
                  <p className="text-2xl sm:text-3xl font-extrabold text-teal-300 mt-1">
                    Up to {formatWeight(summary.potentialMaxCapacity)}
                  </p>
                </div>
              )}
            </div>

            {summary.upgradeSummary && (
              <p className="text-xs sm:text-sm text-slate-300 bg-slate-800/60 px-3 py-2 rounded-lg border border-slate-700/60">
                💡 {summary.upgradeSummary}
              </p>
            )}

            {/* Toggle for Compact Comparison Table */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-xs text-slate-400">
                Calculator below is synced to{" "}
                <strong className="text-emerald-400">
                  {formatWeight(summary.conservativeMinCapacity)}
                </strong>
                .
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <QuickGuideButton guideId="payload-trap" label="Payload Trap Guide" compact />
                <Button
                  size="sm"
                  variant="bordered"
                  color="default"
                  onPress={() => setShowAllTable(!showAllTable)}
                  className="text-xs font-semibold text-slate-200 border-slate-700"
                >
                  {showAllTable
                    ? "Hide Comparison Table"
                    : `View All ${summary.matchingTrims.length} Matching ${
                        summary.matchingTrims.length === 1 ? "Spec" : "Specs"
                      }`}
                </Button>
              </div>
            </div>
          </div>

          {/* Expandable Compact Comparison Table (Only shows differing columns + capacity) */}
          {showAllTable && (
            <div
              tabIndex={0}
              role="region"
              aria-label={`Matching towing packages for ${vehicle.Year} ${vehicle.Make} ${vehicle.Model}`}
              className="w-full overflow-x-auto rounded-xl border border-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <caption className="sr-only">
                  Simplified comparison of matching towing packages
                </caption>
                <thead>
                  <tr className="bg-slate-950/90 text-slate-300 border-b border-slate-800">
                    <th scope="col" className="px-3 py-2.5 font-bold">Configuration</th>
                    <th scope="col" className="px-3 py-2.5 font-bold">Tow Type</th>
                    <th scope="col" className="px-3 py-2.5 font-bold">Axle</th>
                    <th scope="col" className="px-3 py-2.5 font-bold">Package / Notes</th>
                    <th scope="col" className="px-3 py-2.5 font-bold text-right">Max Towing</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.matchingTrims.map((item) => (
                    <tr
                      key={`${item.raw.TrimName}-${item.index}`}
                      className="border-b border-slate-800/60 hover:bg-slate-800/40"
                    >
                      <th scope="row" className="px-3 py-2.5 font-semibold text-white">
                        {item.cabBed} • {item.engine} ({item.drivetrain})
                      </th>
                      <td className="px-3 py-2.5 text-slate-300">{item.towType}</td>
                      <td className="px-3 py-2.5 font-mono text-sky-300">{item.axleRatio}</td>
                      <td className="px-3 py-2.5 text-slate-300 max-w-xs">{item.towPackage}</td>
                      <td className="px-3 py-2.5 font-extrabold text-emerald-400 text-right whitespace-nowrap">
                        {formatWeight(item.capacity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      {/* V3 Camera & Offline OEM Code Scanner Modal */}
      <CameraTowScanner
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        vehicleLabel={`${vehicle.Year} ${vehicle.Make} ${vehicle.Model}`}
        onScanApplied={handleScanApplied}
      />
    </div>
  );
}
