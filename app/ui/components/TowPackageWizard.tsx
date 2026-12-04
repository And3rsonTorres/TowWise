"use client";

import React, { useState, useMemo, useEffect } from "react";
import { Card, CardBody, Button, Chip } from "@heroui/react";
import { Vehicles, Trim } from "@/app/lib/Types";
import { simplifyVehicleTrims, WizardAnswers, QuestionDimension } from "@/app/lib/utils/TrimSimplifier";
import { StickerScanResult } from "@/app/lib/utils/OemTowCodes";
import CameraTowScanner from "./CameraTowScanner";
import QuickGuideButton from "./guides/QuickGuideModal";
import { formatWeight } from "../primitives/hooks";

interface TowPackageWizardProps {
  vehicle: Vehicles;
  unit: "lbs" | "kg";
  onResolvedChange?: (resolved: { activeCapacity: number; selectedTrim: Trim; scannedPayloadLbs?: number }) => void;
}

const DIM_LABELS: Record<QuestionDimension, string> = {
  drivetrain: "Drivetrain",
  engine: "Engine",
  cabBed: "Cab / Bed",
  towType: "Hitch Type",
  towPackage: "Tow Package",
  axleRatio: "Axle Ratio",
};

const TABLE_COLS = ["Configuration", "Tow Type", "Axle", "Package / Notes", "Max Towing"];

export default function TowPackageWizard({ vehicle, unit, onResolvedChange }: TowPackageWizardProps) {
  const [answers, setAnswers] = useState<WizardAnswers>({});
  const [showAllTable, setShowAllTable] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [lastScan, setLastScan] = useState<StickerScanResult | null>(null);

  useEffect(() => {
    setAnswers({});
    setShowAllTable(false);
    setLastScan(null);
  }, [vehicle.Year, vehicle.Make, vehicle.Model]);

  const summary = useMemo(() => simplifyVehicleTrims(vehicle.Trim || [], answers), [vehicle.Trim, answers]);

  useEffect(() => {
    if (!onResolvedChange || !summary.matchingTrims.length) return;
    const conservativeTrim = summary.matchingTrims.toSorted((a, b) => a.capacity - b.capacity)[0]?.raw || vehicle.Trim[0];
    onResolvedChange({ activeCapacity: summary.conservativeMinCapacity, selectedTrim: conservativeTrim, scannedPayloadLbs: lastScan?.payloadLbs });
  }, [summary.conservativeMinCapacity, summary.matchingTrims, lastScan?.payloadLbs, onResolvedChange, vehicle.Trim]);

  const fmt = (lbs: number) => formatWeight(lbs, unit);
  const selectOption = (dim: QuestionDimension, value: string) => setAnswers((p) => ({ ...p, [dim]: value }));
  const clearAnswer = (dim: QuestionDimension) => setAnswers(({ [dim]: _, ...rest }) => rest);

  const handleScanApplied = (result: StickerScanResult) => {
    setLastScan(result);
    const next: WizardAnswers = { ...answers };
    const findOpt = (dim: QuestionDimension, pred: (v: string) => boolean) =>
      summary.questions.find((q) => q.dimension === dim)?.options.find((o) => pred(o.value))?.value;

    if (result.axleRatio) {
      const m = findOpt("axleRatio", (v) => v.toLowerCase().includes(result.axleRatio!.toLowerCase()));
      if (m) next.axleRatio = m;
    }
    if (result.towPackageName) {
      const hint = result.towPackageName.toLowerCase();
      const m = findOpt("towPackage", (v) => v.toLowerCase().includes(hint) || (result.rpoCodes || []).some((c) => v.toUpperCase().includes(c.toUpperCase())));
      if (m) next.towPackage = m;
    }
    setAnswers(next);
  };

  const answeredEntries = Object.entries(answers) as [QuestionDimension, string][];
  const vehicleTitle = `${vehicle.Year} ${vehicle.Make} ${vehicle.Model}`;

  return (
    <div className="space-y-4 my-5">
      <Card className="bg-surface/90 border border-edge-strong/80 shadow-2xl backdrop-blur-md">
        <CardBody className="gap-4 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Chip color="primary" variant="flat" size="sm" className="font-bold text-xs">Smart Package Finder</Chip>
                <Chip color={summary.isExactMatch ? "success" : "warning"} variant="dot" size="sm" className="font-semibold text-xs">
                  {summary.matchingTrims.length} of {summary.totalTrims} configs match
                </Chip>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-ink mt-1.5">{vehicleTitle}</h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" color="secondary" variant="flat" onPress={() => setIsScannerOpen(true)} className="font-semibold text-xs">
                📷 Scan Sticker / Hitch (V3)
              </Button>
              {answeredEntries.length > 0 && (
                <Button size="sm" variant="light" color="default" onPress={() => { setAnswers({}); setLastScan(null); }} className="text-xs text-ink-muted">
                  Reset Filters
                </Button>
              )}
            </div>
          </div>

          {lastScan && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-700/60 text-xs text-emerald-700 dark:text-emerald-200 flex flex-wrap items-center justify-between gap-2">
              <span>📷 <strong>V3 Scanner Applied:</strong> {lastScan.summary}</span>
              {lastScan.payloadLbs && (
                <Chip size="sm" color="success" variant="flat" className="font-bold">
                  Door-Jamb Payload Synced: {lastScan.payloadLbs.toLocaleString()} lbs
                </Chip>
              )}
            </div>
          )}

          {answeredEntries.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {answeredEntries.map(([dim, val]) => (
                <Chip key={dim} size="sm" variant="flat" color={val === "unsure" ? "warning" : "primary"} onClose={() => clearAnswer(dim)} className="text-xs font-semibold">
                  {DIM_LABELS[dim]}: {val === "unsure" ? "Not sure (Safe range)" : val}
                </Chip>
              ))}
            </div>
          )}

          {summary.nextQuestion && (
            <div className="p-4 rounded-xl bg-surface-deep/75 border border-edge space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-ink">{summary.nextQuestion.label}</h3>
                  <p className="text-xs text-ink-subtle mt-0.5">{summary.nextQuestion.helperText}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {summary.nextQuestion.isTechnical && (
                    <Button size="sm" color="secondary" variant="bordered" onPress={() => setIsScannerOpen(true)} className="text-xs font-semibold h-7">
                      📷 Scan Sticker
                    </Button>
                  )}
                  <Button size="sm" color="warning" variant="flat" onPress={() => selectOption(summary.nextQuestion!.dimension, "unsure")} className="text-xs font-semibold h-7">
                    I&apos;m not sure
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {summary.nextQuestion.options.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => selectOption(summary.nextQuestion!.dimension, opt.value)}
                    className="text-left p-3 rounded-xl bg-surface hover:bg-surface-raised border border-edge-strong/80 hover:border-sky-500 transition flex flex-col justify-between gap-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  >
                    <span className="text-xs sm:text-sm font-bold text-ink leading-snug">{opt.value}</span>
                    <div className="flex items-center justify-between text-[11px] text-ink-subtle">
                      <span>{opt.minCap === opt.maxCap ? fmt(opt.maxCap) : `${fmt(opt.minCap)} – ${fmt(opt.maxCap)}`}</span>
                      <span>{opt.count} {opt.count === 1 ? "spec" : "specs"}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="p-4 sm:p-5 rounded-xl bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border border-edge-strong/80 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div>
                <span className="text-[11px] uppercase tracking-wider font-bold text-emerald-700 dark:text-emerald-400 block">
                  {summary.isExactMatch ? "✓ Exact Factory Towing Limit" : "🛡️ Conservative Safe Default (Guaranteed Minimum)"}
                </span>
                <p className="text-3xl sm:text-4xl font-extrabold text-ink mt-1">{fmt(summary.conservativeMinCapacity)}</p>
              </div>
              {!summary.isExactMatch && (
                <div className="sm:border-l sm:border-edge sm:pl-4">
                  <span className="text-[11px] uppercase tracking-wider font-bold text-teal-700 dark:text-teal-400 block">Potential Max with Factory Tow Package</span>
                  <p className="text-2xl sm:text-3xl font-extrabold text-teal-700 dark:text-teal-300 mt-1">Up to {fmt(summary.potentialMaxCapacity)}</p>
                </div>
              )}
            </div>

            {summary.upgradeSummary && (
              <p className="text-xs sm:text-sm text-ink-muted bg-surface-raised/60 px-3 py-2 rounded-lg border border-edge-strong/60">💡 {summary.upgradeSummary}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-xs text-ink-subtle">
                Calculator below is synced to <strong className="text-emerald-700 dark:text-emerald-400">{fmt(summary.conservativeMinCapacity)}</strong>.
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <QuickGuideButton guideId="payload-trap" label="Payload Trap Guide" compact />
                <Button size="sm" variant="bordered" color="default" onPress={() => setShowAllTable(!showAllTable)} className="text-xs font-semibold text-ink-muted border-edge-strong">
                  {showAllTable ? "Hide Comparison Table" : `View All ${summary.matchingTrims.length} Matching ${summary.matchingTrims.length === 1 ? "Spec" : "Specs"}`}
                </Button>
              </div>
            </div>
          </div>

          {showAllTable && (
            <div tabIndex={0} role="region" aria-label={`Matching towing packages for ${vehicleTitle}`} className="w-full overflow-x-auto rounded-xl border border-edge focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <caption className="sr-only">Simplified comparison of matching towing packages</caption>
                <thead>
                  <tr className="bg-surface-deep/90 text-ink-muted border-b border-edge">
                    {TABLE_COLS.map((col, i) => (
                      <th key={col} scope="col" className={`px-3 py-2.5 font-bold ${i === 4 ? "text-right" : ""}`}>{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {summary.matchingTrims.map((item) => (
                    <tr key={`${item.raw.TrimName}-${item.index}`} className="border-b border-edge/60 hover:bg-surface-raised/40">
                      <th scope="row" className="px-3 py-2.5 font-semibold text-ink">{item.cabBed} • {item.engine} ({item.drivetrain})</th>
                      <td className="px-3 py-2.5 text-ink-muted">{item.towType}</td>
                      <td className="px-3 py-2.5 font-mono text-sky-700 dark:text-sky-300">{item.axleRatio}</td>
                      <td className="px-3 py-2.5 text-ink-muted max-w-xs">{item.towPackage}</td>
                      <td className="px-3 py-2.5 font-extrabold text-emerald-700 dark:text-emerald-400 text-right whitespace-nowrap">{fmt(item.capacity)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      <CameraTowScanner isOpen={isScannerOpen} onClose={() => setIsScannerOpen(false)} vehicleLabel={vehicleTitle} onScanApplied={handleScanApplied} />
    </div>
  );
}
