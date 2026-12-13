"use client";

import React, { useState, useMemo, useEffect } from "react";
import { Card, CardBody, Button, Chip } from "@heroui/react";
import { Vehicles, Trim } from "@/app/lib/Types";
import { simplifyVehicleTrims, WizardAnswers, QuestionDimension } from "@/app/lib/utils/TrimSimplifier";
import { StickerScanResult } from "@/app/lib/utils/OemTowCodes";
import dynamic from "next/dynamic";
import QuickGuideButton from "./guides/QuickGuideModal";
import { formatWeight } from "../primitives/hooks";
import { useLocale, type MessageKey } from "@/app/lib/i18n";

const CameraTowScanner = dynamic(() => import("./CameraTowScanner"));

interface TowPackageWizardProps {
  vehicle: Vehicles;
  unit: "lbs" | "kg";
  onResolvedChange?: (resolved: { activeCapacity: number; selectedTrim: Trim; scannedPayloadLbs?: number }) => void;
}

const DIM_LABEL_KEYS: Record<QuestionDimension, MessageKey> = {
  drivetrain: "wiz.dim.drivetrain",
  engine: "wiz.dim.engine",
  cabBed: "wiz.dim.cabBed",
  towType: "wiz.dim.towType",
  towPackage: "wiz.dim.towPackage",
  axleRatio: "wiz.dim.axleRatio",
};

const QUESTION_KEYS: Record<QuestionDimension, { label: MessageKey; help: MessageKey }> = {
  drivetrain: { label: "wiz.q.drivetrain.label", help: "wiz.q.drivetrain.help" },
  engine: { label: "wiz.q.engine.label", help: "wiz.q.engine.help" },
  cabBed: { label: "wiz.q.cabBed.label", help: "wiz.q.cabBed.help" },
  towType: { label: "wiz.q.towType.label", help: "wiz.q.towType.help" },
  towPackage: { label: "wiz.q.towPackage.label", help: "wiz.q.towPackage.help" },
  axleRatio: { label: "wiz.q.axleRatio.label", help: "wiz.q.axleRatio.help" },
};

const TABLE_COL_KEYS: MessageKey[] = [
  "wiz.col.config",
  "wiz.col.towType",
  "wiz.col.axle",
  "wiz.col.package",
  "wiz.col.maxTow",
];

function TowPackageWizardInner({ vehicle, unit, onResolvedChange }: TowPackageWizardProps) {
  const { t } = useLocale();
  const [answers, setAnswers] = useState<WizardAnswers>({});
  const [showAllTable, setShowAllTable] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [lastScan, setLastScan] = useState<StickerScanResult | null>(null);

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

  const localizedUpgradeSummary = useMemo(() => {
    if (!summary.upgradeSummary || summary.matchingTrims.length <= 1) return null;
    const topTrim = summary.matchingTrims.toSorted((a, b) => b.capacity - a.capacity)[0];
    const reasons: string[] = [];
    if (summary.differingDimensions.includes("towPackage") && topTrim.towPackage !== "Standard Equipment") {
      reasons.push(topTrim.towPackage);
    }
    if (summary.differingDimensions.includes("axleRatio") && topTrim.axleRatio !== "Standard") {
      reasons.push(t("wiz.axleSuffix", { ratio: topTrim.axleRatio }));
    }
    if (summary.differingDimensions.includes("towType")) reasons.push(topTrim.towType);
    if (summary.differingDimensions.includes("engine")) reasons.push(topTrim.engine);
    const maxStr = summary.potentialMaxCapacity.toLocaleString();
    return reasons.length > 0
      ? t("wiz.upgradeRequires", { lbs: maxStr, reasons: reasons.join(" + ") })
      : t("wiz.upgradeDepends", { lbs: maxStr });
  }, [summary, t]);

  const answeredEntries = Object.entries(answers) as [QuestionDimension, string][];
  const vehicleTitle = `${vehicle.Year} ${vehicle.Make} ${vehicle.Model}`;

  return (
    <div className="space-y-4 my-5">
      <Card className="bg-surface border border-edge shadow-2xl rounded-2xl">
        <CardBody className="gap-4 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Chip color="primary" variant="flat" size="sm" className="font-bold text-xs">{t("wiz.badge")}</Chip>
                <Chip color={summary.isExactMatch ? "success" : "warning"} variant="dot" size="sm" className="font-semibold text-xs text-ink">
                  {t("wiz.matchCount", { matched: summary.matchingTrims.length, total: summary.totalTrims })}
                </Chip>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-ink mt-1.5">{vehicleTitle}</h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" radius="full" color="primary" variant="solid" onPress={() => setIsScannerOpen(true)} className="font-bold text-xs px-4">
                📷 {t("wiz.scanBtn")}
              </Button>
              {answeredEntries.length > 0 && (
                <Button size="sm" radius="lg" variant="flat" color="default" onPress={() => { setAnswers({}); setLastScan(null); }} className="text-xs font-semibold text-ink bg-surface-raised border border-edge-strong">
                  {t("wiz.resetFilters")}
                </Button>
              )}
            </div>
          </div>

          {lastScan && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-500 dark:border-emerald-700 text-xs text-emerald-900 dark:text-emerald-200 flex flex-wrap items-center justify-between gap-2">
              <span>📷 <strong>{t("wiz.scanApplied")}</strong> {lastScan.summary}</span>
              {lastScan.payloadLbs && (
                <Chip size="sm" color="success" variant="flat" className="font-bold">
                  {t("wiz.payloadSynced", { lbs: lastScan.payloadLbs.toLocaleString() })}
                </Chip>
              )}
            </div>
          )}

          {answeredEntries.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {answeredEntries.map(([dim, val]) => (
                <Chip key={dim} size="sm" variant="flat" color={val === "unsure" ? "warning" : "primary"} onClose={() => clearAnswer(dim)} className="text-xs font-semibold">
                  {t(DIM_LABEL_KEYS[dim])}: {val === "unsure" ? t("wiz.notSureChip") : val}
                </Chip>
              ))}
            </div>
          )}

          {summary.nextQuestion && (
            <div className="p-4 rounded-xl bg-surface-deep border border-edge space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-ink">{t(QUESTION_KEYS[summary.nextQuestion.dimension].label)}</h3>
                  <p className="text-xs text-ink-subtle mt-0.5">{t(QUESTION_KEYS[summary.nextQuestion.dimension].help)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {summary.nextQuestion.isTechnical && (
                    <Button size="sm" radius="lg" color="primary" variant="bordered" onPress={() => setIsScannerOpen(true)} className="text-xs font-semibold h-8">
                      📷 {t("wiz.scanShort")}
                    </Button>
                  )}
                  <Button size="sm" radius="lg" color="warning" variant="flat" onPress={() => selectOption(summary.nextQuestion!.dimension, "unsure")} className="text-xs font-semibold h-8">
                    {t("wiz.notSureBtn")}
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {summary.nextQuestion.options.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => selectOption(summary.nextQuestion!.dimension, opt.value)}
                    className="text-left p-3 rounded-xl bg-surface hover:bg-surface-raised border border-edge-strong hover:border-accent transition flex flex-col justify-between gap-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <span className="text-xs sm:text-sm font-bold text-ink leading-snug">{opt.value}</span>
                    <div className="flex items-center justify-between text-xs text-ink-subtle">
                      <span>{opt.minCap === opt.maxCap ? fmt(opt.maxCap) : `${fmt(opt.minCap)} – ${fmt(opt.maxCap)}`}</span>
                      <span>{opt.count} {opt.count === 1 ? t("wiz.specSingle") : t("wiz.specPlural")}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="p-4 sm:p-5 rounded-2xl bg-surface-deep border border-edge-strong space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div>
                <span className="text-xs uppercase tracking-wider font-bold text-emerald-700 dark:text-emerald-400 block">
                  {summary.isExactMatch ? `✓ ${t("wiz.exactLimit")}` : `🛡️ ${t("wiz.safeDefault")}`}
                </span>
                <p className="text-3xl sm:text-4xl font-extrabold text-ink mt-1">{fmt(summary.conservativeMinCapacity)}</p>
              </div>
              {!summary.isExactMatch && (
                <div className="sm:border-l sm:border-edge sm:pl-4">
                  <span className="text-xs uppercase tracking-wider font-bold text-accent block">{t("wiz.potentialMax")}</span>
                  <p className="text-2xl sm:text-3xl font-extrabold text-accent mt-1">{t("wiz.upTo", { wt: fmt(summary.potentialMaxCapacity) })}</p>
                </div>
              )}
            </div>

            {localizedUpgradeSummary && (
              <p className="text-xs sm:text-sm text-ink-muted bg-surface px-3.5 py-2.5 rounded-xl border border-edge">💡 {localizedUpgradeSummary}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-xs text-ink-subtle">
                {t("wiz.syncedNote")} <strong className="text-emerald-700 dark:text-emerald-400">{fmt(summary.conservativeMinCapacity)}</strong>.
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <QuickGuideButton guideId="payload-trap" label={t("wiz.payloadGuide")} compact />
                <Button size="sm" radius="lg" variant="bordered" color="default" onPress={() => setShowAllTable(!showAllTable)} className="text-xs font-semibold text-ink border-edge-strong bg-surface">
                  {showAllTable ? t("wiz.hideTable") : t("wiz.viewTable", { n: summary.matchingTrims.length, unit: summary.matchingTrims.length === 1 ? t("wiz.matchingSingle") : t("wiz.matchingPlural") })}
                </Button>
              </div>
            </div>
          </div>

          {showAllTable && (
            <div tabIndex={0} role="region" aria-label={`${vehicleTitle}`} className="w-full overflow-x-auto rounded-xl border border-edge focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <caption className="sr-only">{vehicleTitle}</caption>
                <thead>
                  <tr className="bg-surface-deep text-ink-muted border-b border-edge">
                    {TABLE_COL_KEYS.map((colKey, i) => (
                      <th key={colKey} scope="col" className={`px-3 py-2.5 font-bold ${i === 4 ? "text-right" : ""}`}>{t(colKey)}</th>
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

      {isScannerOpen && (
        <CameraTowScanner
          isOpen={isScannerOpen}
          onClose={() => setIsScannerOpen(false)}
          vehicleLabel={vehicleTitle}
          onScanApplied={handleScanApplied}
        />
      )}
    </div>
  );
}

export default function TowPackageWizard(props: TowPackageWizardProps) {
  const vehicleKey = `${props.vehicle.Year}-${props.vehicle.Make}-${props.vehicle.Model}`;
  return <TowPackageWizardInner key={vehicleKey} {...props} />;
}
