"use client";

import React, { useState } from "react";
import { Chip, Button, Slider } from "@heroui/react";
import {
  HitchDropResult,
  VehicleBodyType,
  BallDiameterSize,
  DEFAULT_VEHICLE_GEOMETRY,
  calculateWdhTransfer,
} from "@/app/lib/utils/HitchDropCalculator";
import QuickGuideButton from "./guides/QuickGuideModal";
import { TowIcon } from "../primitives/TowIcons";
import { MetricTile, statusToChipColor } from "../primitives/TelemetryPrimitives";
import { useLocale, type MessageKey } from "@/app/lib/i18n";

interface HitchLevelingDiagramProps {
  vehicleName: string;
  vehicleBodyType: VehicleBodyType;
  hitchDropResult: HitchDropResult;
  ballSize?: BallDiameterSize;
  grossTrailerWeight?: number;
  tongueWeight?: number;
}

const VEHICLE_LABEL_KEYS: Record<VehicleBodyType, MessageKey> = {
  truck: "hitch.veh.truck",
  suv: "hitch.veh.suv",
  van: "hitch.veh.van",
  crossover_car: "hitch.veh.crossover_car",
};

const FALR_NOTICE_CLASSES: Record<string, string> = {
  optimal: "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800/40 text-emerald-700 dark:text-emerald-200",
  full: "bg-sky-50 dark:bg-sky-950/40 border-sky-300 dark:border-sky-800/40 text-sky-700 dark:text-sky-200",
  under_tensioned: "bg-orange-50 dark:bg-orange-950/40 border-orange-300 dark:border-orange-700/50 text-orange-700 dark:text-orange-200",
  over_tensioned: "bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800/40 text-rose-700 dark:text-rose-200",
};

const SVG_GRADIENTS: { id: string; horiz?: boolean; diag?: boolean; stops: [string, string][] }[] = [
  { id: "telemetryVehGrad", stops: [["0%", "#334155"], ["100%", "#1E293B"]] },
  { id: "trailerUpperGrad", stops: [["0%", "#FEFCE8"], ["100%", "#FEF3C7"]] },
  { id: "trailerStripeGrad", stops: [["0%", "#14B8A6"], ["100%", "#0D9488"]] },
  { id: "trailerRockGuard", stops: [["0%", "#475569"], ["100%", "#1E293B"]] },
  { id: "chromeBallGrad", diag: true, stops: [["0%", "#FFFFFF"], ["50%", "#CBD5E1"], ["100%", "#64748B"]] },
  { id: "tireGrad", stops: [["0%", "#334155"], ["100%", "#0F172A"]] },
  { id: "springBarGrad", horiz: true, stops: [["0%", "#0F172A"], ["45%", "#475569"], ["100%", "#0284C7"]] },
];

/** Reusable SVG alloy/beadlock wheel with 4 lug nuts */
const SvgAlloyWheel = ({ cx, cy, r, rimR, rimFill, rimStroke, lugFill }: { cx: number; cy: number; r: number; rimR: number; rimFill: string; rimStroke: string; lugFill: string }) => (
  <>
    <circle cx={cx} cy={cy} r={r} fill="url(#tireGrad)" stroke="#1E293B" strokeWidth={r > 17 ? 2.5 : 2} />
    <circle cx={cx} cy={cy} r={rimR} fill={rimFill} stroke={rimStroke} strokeWidth="1.5" />
    <circle cx={cx} cy={cy} r="4" fill="#0F172A" />
    {[[-3, -3], [3, -3], [-3, 3], [3, 3]].map(([dx, dy], i) => (
      <circle key={i} cx={cx + dx} cy={cy + dy} r="1" fill={lugFill} />
    ))}
  </>
);

/** Compact vehicle rear-quarter silhouette switch */
const VehicleBodySvg = ({ type }: { type: VehicleBodyType }) => {
  const arch = "M 101 110 A 26 26 0 0 0 49 110";
  const specs = {
    truck: { path: "M 10 65 L 122 65 L 122 110 L 99 110 A 24 24 0 0 0 51 110 L 10 110 Z", tag: "TOWWISE 4X4", tagY: 85, bumper: [112, 108, 16, 12], shackleX: 120 },
    suv: { path: "M 10 44 L 98 44 L 118 70 L 122 110 L 99 110 A 24 24 0 0 0 51 110 L 10 110 Z", tag: "TOWWISE SUV", tagY: 85, bumper: [114, 108, 14, 12], shackleX: 121 },
    van: { path: "M 10 35 L 115 35 L 122 45 L 122 110 L 99 110 A 24 24 0 0 0 51 110 L 10 110 Z", tag: "CARGO VAN", tagY: 85, bumper: [112, 110, 16, 12], shackleX: 0 },
    crossover_car: { path: "M 10 52 L 85 52 L 115 78 L 122 110 L 99 110 A 24 24 0 0 0 51 110 L 10 110 Z", tag: "CROSSOVER", tagY: 95, bumper: [114, 110, 12, 10], shackleX: 0 },
  }[type];

  return (
    <g id={`${type}-body`}>
      {type === "truck" && (
        <>
          <rect x="25" y="44" width="75" height="4" rx="1" fill="#334155" />
          <line x1="35" y1="48" x2="35" y2="65" stroke="#334155" strokeWidth="3" />
          <line x1="90" y1="48" x2="90" y2="65" stroke="#334155" strokeWidth="3" />
        </>
      )}
      {type === "suv" && (
        <>
          <rect x="18" y="38" width="82" height="4" rx="1" fill="#475569" />
          <rect x="28" y="42" width="5" height="4" fill="#334155" />
          <rect x="85" y="42" width="5" height="4" fill="#334155" />
        </>
      )}
      <path d={specs.path} fill="url(#telemetryVehGrad)" stroke="#475569" strokeWidth="2" />
      <path d={arch} fill="none" stroke="#0F172A" strokeWidth="3" />
      {type === "truck" && (
        <>
          <line x1="114" y1="68" x2="114" y2="106" stroke="#0F172A" strokeWidth="1.5" />
          <rect x="110" y="78" width="6" height="5" rx="1" fill="#0F172A" />
          <rect x="10" y="62" width="114" height="4" rx="1" fill="#0F172A" />
          <rect x="118" y="70" width="5" height="18" rx="1.5" fill="#EF4444" stroke="#991B1B" strokeWidth="1" />
          <rect x="118" y="88" width="5" height="6" rx="1" fill="#F8FAFC" />
        </>
      )}
      {type === "suv" && (
        <>
          <polygon points="50,47 95,47 114,69 50,69" fill="#0F172A" stroke="#334155" strokeWidth="1" />
          <rect x="114" y="74" width="8" height="12" rx="1.5" fill="#EF4444" stroke="#991B1B" strokeWidth="1" />
        </>
      )}
      {type === "van" && (
        <>
          <line x1="85" y1="38" x2="85" y2="110" stroke="#0F172A" strokeWidth="1.5" strokeDasharray="4 2" />
          <rect x="35" y="42" width="75" height="26" rx="2" fill="#0F172A" stroke="#334155" strokeWidth="1" />
          <rect x="118" y="55" width="5" height="35" rx="1" fill="#EF4444" stroke="#991B1B" strokeWidth="1" />
        </>
      )}
      {type === "crossover_car" && (
        <>
          <polygon points="45,55 83,55 110,76 45,76" fill="#0F172A" stroke="#334155" strokeWidth="1" />
          <rect x="115" y="78" width="7" height="10" rx="1" fill="#EF4444" stroke="#991B1B" strokeWidth="1" />
        </>
      )}
      <rect x={specs.bumper[0]} y={specs.bumper[1]} width={specs.bumper[2]} height={specs.bumper[3]} rx="2" fill="#0F172A" stroke="#475569" strokeWidth="1.5" />
      {specs.shackleX > 0 && <circle cx={specs.shackleX} cy="118" r="2.5" fill="#EF4444" stroke="#991B1B" strokeWidth="1" />}
      <text x="20" y={specs.tagY} fill="#86EFAC" fontSize={type === "crossover_car" ? 7 : 8} fontWeight="extrabold" opacity="0.6">
        {specs.tag}
      </text>
    </g>
  );
};

export const HitchLevelingDiagram: React.FC<HitchLevelingDiagramProps> = ({
  vehicleBodyType,
  hitchDropResult,
  ballSize,
  grossTrailerWeight,
  tongueWeight,
}) => {
  const { t } = useLocale();
  const [showCorrected, setShowCorrected] = useState(true);
  const effectiveBallSize = ballSize || hitchDropResult.ballDiameterRecommendation;
  const ballR = effectiveBallSize === '1-7/8"' ? 5.2 : effectiveBallSize === '2-5/16"' ? 7.8 : 6.5;
  const defaultGeo = DEFAULT_VEHICLE_GEOMETRY[vehicleBodyType] || { wheelbaseInches: 145, rearOverhangInches: 48 };
  const [wdhEnabled, setWdhEnabled] = useState(false);
  const [falrPercent, setFalrPercent] = useState(50);
  const [customWheelbase, setCustomWheelbase] = useState(defaultGeo.wheelbaseInches);
  const [customOverhang, setCustomOverhang] = useState(defaultGeo.rearOverhangInches);
  const [showAdvancedGeometry, setShowAdvancedGeometry] = useState(false);

  const effectiveGTW = grossTrailerWeight || 4500;
  const effectiveTW = tongueWeight && tongueWeight > 0 ? tongueWeight : Math.round(effectiveGTW * 0.12);
  const isWdhRecommended = effectiveGTW >= 5000 || effectiveTW >= 500;
  const wdh = calculateWdhTransfer({
    tongueWeight: effectiveTW,
    wheelbaseInches: customWheelbase,
    rearOverhangInches: customOverhang,
    falrPercent: wdhEnabled ? falrPercent : 0,
    initialSquatInches: hitchDropResult.squatInches || 1.25,
  });

  const activeHitchH = Number((hitchDropResult.effectiveHitchHeight + (wdhEnabled ? wdh.squatRecoveryInches : 0)).toFixed(2));
  const groundY = 135;
  const simHitchY = Number((groundY - activeHitchH * 2.6).toFixed(1));
  const simCouplerLevelY = Number((groundY - hitchDropResult.trailerCouplerHeight * 2.6).toFixed(1));
  const simCouplerY = showCorrected ? simCouplerLevelY : simHitchY;
  const trailerAngle = showCorrected ? 0 : Number((-(activeHitchH - hitchDropResult.trailerCouplerHeight) * 1.6).toFixed(1));
  const vehicleTypeLabel = t(VEHICLE_LABEL_KEYS[vehicleBodyType] ?? "hitch.veh.crossover_car");
  const falrColor = statusToChipColor(wdh.falrStatus);
  const stanceOk = showCorrected || hitchDropResult.trailerStance === "level";
  const flexArch = Number(((falrPercent / 100) * 4.5).toFixed(1));
  const falrLabelLoc = t(`hitch.falr.${wdh.falrStatus}.label` as MessageKey);
  const falrAdviceLoc = t(`hitch.falr.${wdh.falrStatus}.advice` as MessageKey);

  return (
    <div className="bg-surface-deep/80 p-4 sm:p-5 rounded-xl border border-edge shadow-xl mb-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-3 pb-3 border-b border-edge/80">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs uppercase font-extrabold tracking-wider text-ink-muted">{t("hitch.title")}</span>
            <Chip size="sm" variant="flat" color="primary" className="text-[11px] font-bold">{vehicleTypeLabel}</Chip>
            <Chip size="sm" variant="flat" color="primary" className="text-[11px] font-bold">{t("advisor.ballSuffix", { size: effectiveBallSize })}</Chip>
          </div>
          <p className="text-[11px] text-ink-subtle mt-0.5">{t("hitch.subtitle")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <QuickGuideButton guideId="hitch-wdh" label={t("hitch.guideBtn")} compact />
          {hitchDropResult.mountType !== "level" && (
            <Button size="sm" variant={showCorrected ? "solid" : "bordered"} color={showCorrected ? "primary" : "warning"} className="text-xs font-semibold h-7 px-2.5" onPress={() => setShowCorrected(!showCorrected)}>
              {showCorrected ? t("hitch.corrected") : t("hitch.uncorrected")}
            </Button>
          )}
          <Chip size="sm" variant="dot" color={stanceOk ? "success" : statusToChipColor(hitchDropResult.trailerStance)} className="text-xs font-semibold">
            {stanceOk ? t("hitch.stanceOptimal") : hitchDropResult.trailerStance === "nose_high" ? t("hitch.stanceNoseHigh") : t("hitch.stanceNoseLow")}
          </Chip>
        </div>
      </div>

      <div className="w-full flex justify-center py-2 px-2 overflow-x-auto telemetry-stage rounded-xl border border-slate-800">
        <svg viewBox="0 0 620 160" className="w-full max-w-2xl h-36 sm:h-44 overflow-visible select-none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            {SVG_GRADIENTS.map((g) => (
              <linearGradient key={g.id} id={g.id} x1="0%" y1="0%" x2={g.horiz || g.diag ? "100%" : "0%"} y2={g.horiz ? "0%" : "100%"}>
                {g.stops.map(([offset, stopColor]) => (
                  <stop key={offset} offset={offset} stopColor={stopColor} />
                ))}
              </linearGradient>
            ))}
          </defs>

          <line x1="10" y1={groundY} x2="610" y2={groundY} stroke="#475569" strokeWidth="2.5" strokeDasharray="6 4" />
          <text x="575" y={groundY + 14} fill="#64748B" fontSize="9" fontWeight="bold">{t("hitch.svgGround")}</text>

          <g id="vehicle-rear-profile">
            <SvgAlloyWheel cx={75} cy={groundY - 18} r={18} rimR={10} rimFill="#334155" rimStroke="#2DD4BF" lugFill="#CBD5E1" />
            <VehicleBodySvg type={vehicleBodyType} />
            <rect x="118" y={simHitchY - 6} width="24" height="14" rx="2" fill="#1E293B" stroke="#0284C7" strokeWidth="2" />
            <rect x="139" y={simHitchY - 8} width="4" height="18" rx="1" fill="#38BDF8" />
            <text x="75" y={simHitchY - 10} fill="#38BDF8" fontSize="9" fontWeight="extrabold">{t("hitch.svgHitch")} {hitchDropResult.effectiveHitchHeight}&quot;</text>
            <line x1="120" y1={simHitchY} x2="120" y2={groundY} stroke="#0284C7" strokeWidth="1" strokeDasharray="2 2" />
          </g>

          <g id="hitch-connection">
            {wdhEnabled ? (
              <g id="wdh-trunnion-assembly">
                <path d={`M 124 ${simHitchY} L 148 ${simHitchY} L 148 ${simCouplerY + 2} L 168 ${simCouplerY + 2}`} fill="none" stroke="#334155" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
                <rect x="146" y={simCouplerY - 8} width="20" height="22" rx="3" fill="#1E293B" stroke="#0284C7" strokeWidth="1.5" />
                <circle cx="151" cy={simCouplerY - 2} r="2" fill="#94A3B8" />
                <circle cx="151" cy={simCouplerY + 6} r="2" fill="#94A3B8" />
                <circle cx="159" cy={simCouplerY + 5} r="3" fill="#2DD4BF" />
                <rect x="162" y={simCouplerY - 3} width="14" height="4" rx="1" fill="#CBD5E1" />
                <circle cx="170" cy={simCouplerY - ballR - 1} r={ballR} fill="url(#chromeBallGrad)" stroke="#64748B" strokeWidth="1" />
                <path d={`M 159 ${simCouplerY + 5} Q 195 ${simCouplerY + 16 - flexArch} 234 ${simCouplerY + 12}`} fill="none" stroke="#38BDF8" strokeWidth={falrPercent > 75 ? 5.5 : 4.5} strokeLinecap="round" opacity="0.35" />
                <path d={`M 159 ${simCouplerY + 5} Q 195 ${simCouplerY + 16 - flexArch} 234 ${simCouplerY + 12}`} fill="none" stroke="url(#springBarGrad)" strokeWidth="3.5" strokeLinecap="round" />
                <rect x="230" y={simCouplerY + 4} width="6" height="18" rx="1" fill="#334155" stroke="#2DD4BF" strokeWidth="1" />
                <line x1="228" y1={simCouplerY + 15} x2="238" y2={simCouplerY + 15} stroke="#2DD4BF" strokeWidth="2.5" />
                <circle cx="228" cy={simCouplerY + 15} r="2" fill="#EF4444" />
                <rect x="231" y={simCouplerY + 11} width="4" height="2" fill="#38BDF8" />
              </g>
            ) : showCorrected && hitchDropResult.mountType !== "level" ? (
              <g id={`${hitchDropResult.mountType}-shank`}>
                <path d={`M 124 ${simHitchY} L 150 ${simHitchY} L 150 ${simCouplerY} L 172 ${simCouplerY}`} fill="none" stroke={hitchDropResult.mountType === "drop" ? "#F97316" : "#38BDF8"} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
                <polygon
                  points={`150,${simHitchY} 150,${simCouplerY} 138,${hitchDropResult.mountType === "drop" ? simCouplerY : simHitchY}`}
                  fill={hitchDropResult.mountType === "drop" ? "#EA580C" : "#0284C7"}
                  opacity="0.6"
                />
                <rect x="166" y={simCouplerY - 2} width="12" height="4" rx="1" fill="#CBD5E1" />
                <circle cx="172" cy={simCouplerY - ballR - 1} r={ballR} fill="url(#chromeBallGrad)" stroke="#64748B" strokeWidth="1" />
              </g>
            ) : (
              <g id={showCorrected ? "straight-shank" : "uncorrected-connection"}>
                <line
                  x1="124"
                  y1={simHitchY}
                  x2="172"
                  y2={showCorrected ? simCouplerY : simHitchY}
                  stroke={showCorrected ? "#10B981" : "#EF4444"}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={showCorrected ? undefined : "4 2"}
                />
                <circle cx="172" cy={(showCorrected ? simCouplerY : simHitchY) - ballR - 1} r={ballR} fill="url(#chromeBallGrad)" stroke={showCorrected ? "#64748B" : "#EF4444"} strokeWidth="1" />
              </g>
            )}
          </g>

          <g id="trailer-assembly" transform={`rotate(${trailerAngle}, 415, ${groundY - 17})`} className="transition-transform duration-500 ease-out">
            <text x="175" y={simCouplerLevelY - 14} fill="#10B981" fontSize="9" fontWeight="extrabold">{t("hitch.svgCoupler")} {hitchDropResult.trailerCouplerHeight}&quot;</text>
            <line x1="172" y1={simCouplerLevelY} x2="172" y2={groundY} stroke="#10B981" strokeWidth="1" strokeDasharray="2 2" />
            <path d={`M 172 ${simCouplerY - 7} L 180 ${simCouplerY - 7} L 182 ${simCouplerY} L 195 ${simCouplerY} L 245 116`} fill="none" stroke="#E2E8F0" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="174" y={simCouplerY - 11} width="6" height="4" rx="1" fill="#2DD4BF" />
            <line x1="182" y1={simCouplerY + 3} x2="245" y2="122" stroke="#475569" strokeWidth="4" />
            <line x1="202" y1={simCouplerY - 8} x2="202" y2={simCouplerY + 18} stroke="#94A3B8" strokeWidth="3.5" />
            <rect x="198" y={simCouplerY - 12} width="8" height="4" rx="1" fill="#334155" />
            <line x1="196" y1={simCouplerY + 18} x2="208" y2={simCouplerY + 18} stroke="#64748B" strokeWidth="2.5" />
            {[220, 231].map((x) => (
              <React.Fragment key={x}>
                <rect x={x} y="88" width="10" height="20" rx="3" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
                <rect x={x + 3} y="84" width="4" height="4" rx="1" fill="#64748B" />
              </React.Fragment>
            ))}
            <path d="M 285 32 L 530 32 Q 545 32 545 48 L 545 88 L 245 88 L 245 68 Q 245 32 285 32 Z" fill="url(#trailerUpperGrad)" stroke="#64748B" strokeWidth="2" />
            <path d="M 245 88 L 545 88 L 545 102 L 245 102 Z" fill="url(#trailerStripeGrad)" stroke="#0F766E" strokeWidth="1" />
            <path d="M 245 102 L 545 102 L 545 120 L 439 120 A 24 24 0 0 0 391 120 L 245 120 Z" fill="url(#trailerRockGuard)" stroke="#1E293B" strokeWidth="2" />
            <rect x="365" y="24" width="42" height="8" rx="2" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
            <line x1="375" y1="26" x2="395" y2="26" stroke="#94A3B8" strokeWidth="1" />
            <rect x="290" y="48" width="30" height="68" rx="3" fill="#F1F5F9" stroke="#14B8A6" strokeWidth="1.5" />
            <rect x="296" y="55" width="18" height="22" rx="2" fill="#0F172A" stroke="#CBD5E1" strokeWidth="1" />
            <circle cx="316" cy="85" r="2" fill="#334155" />
            <rect x="345" y="48" width="62" height="28" rx="3" fill="#0F172A" stroke="#CBD5E1" strokeWidth="1.5" />
            <line x1="376" y1="48" x2="376" y2="76" stroke="#475569" strokeWidth="1" />
            <polygon points="348,51 370,51 362,73 348,73" fill="#38BDF8" opacity="0.25" />
            <rect x="430" y="50" width="36" height="22" rx="2" fill="#0F172A" stroke="#CBD5E1" strokeWidth="1.5" />
            <path d="M 389 120 A 26 26 0 0 1 441 120 Z" fill="#0F172A" stroke="#14B8A6" strokeWidth="2" />
            <SvgAlloyWheel cx={415} cy={groundY - 17} r={17} rimR={9} rimFill="#CBD5E1" rimStroke="#475569" lugFill="#FFFFFF" />
            <circle cx="258" cy="42" r="2.5" fill="#2DD4BF" stroke="#0F766E" strokeWidth="0.5" />
            <circle cx="538" cy="42" r="2.5" fill="#EF4444" stroke="#991B1B" strokeWidth="0.5" />
            <rect x="542" y="105" width="3" height="10" rx="1" fill="#EF4444" />
            <rect x="543" y="112" width="10" height="7" rx="1" fill="#334155" />
            <rect x="548" y="86" width="7" height="28" rx="2" fill="#0F172A" stroke="#334155" strokeWidth="1" />
            <text x="475" y="70" fill="#0F766E" fontSize="9" fontWeight="900" fontStyle="italic" letterSpacing="1">AERO</text>
          </g>
        </svg>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center text-[11px] text-ink-subtle pt-2 border-t border-edge gap-1">
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-sky-400" />{t("hitch.legendHitch")}</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400" />{t("hitch.legendCoupler")}</span>
      </div>

      <div className="mt-4 pt-3 border-t border-edge">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs uppercase font-extrabold tracking-wider text-ink-muted">{t("hitch.wdhTitle")}</span>
            {isWdhRecommended && <Chip size="sm" variant="flat" color="warning" className="text-[10px] font-bold">{t("hitch.wdhRecChip")}</Chip>}
            {wdhEnabled && <Chip size="sm" variant="dot" color={falrColor} className="text-[11px] font-bold">{falrLabelLoc}</Chip>}
          </div>
          <Button size="sm" variant={wdhEnabled ? "solid" : "bordered"} color={wdhEnabled ? "primary" : "default"} className="text-xs font-bold h-7 px-3" onPress={() => setWdhEnabled(!wdhEnabled)}>
            {wdhEnabled ? t("hitch.wdhEngaged") : t("hitch.wdhEngageBtn")}
          </Button>
        </div>

        {wdhEnabled ? (
          <div className="space-y-3 bg-surface/50 p-3 sm:p-4 rounded-xl border border-edge/80">
            <div>
              <div className="flex justify-between items-center mb-1.5 flex-wrap gap-1">
                <label className="text-xs font-semibold text-ink-muted">
                  {t("hitch.falrLabel")} <span className="text-primary-400 font-extrabold text-sm">{falrPercent}%</span>
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-ink-subtle">{t("hitch.falrTarget")}</span>
                  {falrPercent !== 50 && (
                    <Button size="sm" variant="light" color="primary" className="text-[10px] h-5 px-1.5 min-w-0" onPress={() => setFalrPercent(50)}>
                      {t("hitch.falrReset")}
                    </Button>
                  )}
                </div>
              </div>
              <Slider size="sm" step={5} minValue={0} maxValue={120} value={falrPercent} onChange={(v) => setFalrPercent(typeof v === "number" ? v : v[0])} color={falrColor} className="max-w-full" />
              <div className="flex justify-between text-[10px] text-ink-subtle mt-1 font-medium">
                <span>{t("hitch.falrTick0")}</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-bold">{t("hitch.falrTick50")}</span>
                <span>75%</span>
                <span>{t("hitch.falrTick100")}</span>
                <span className="text-rose-700 dark:text-rose-400">{t("hitch.falrTick120")}</span>
              </div>
            </div>

            <div className={`p-2.5 rounded-lg border text-xs leading-relaxed flex items-start gap-2 ${FALR_NOTICE_CLASSES[wdh.falrStatus] ?? FALR_NOTICE_CLASSES.over_tensioned}`}>
              <TowIcon name="bulb" size={15} className="mt-0.5" />
              <span><strong>{falrLabelLoc}:</strong> {falrAdviceLoc}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <MetricTile align="center" tone="deep" size="sm" label={t("hitch.tileFront")} value={`+${wdh.frontRestoredLbs.toLocaleString()} lbs`} valueClass="text-emerald-700 dark:text-emerald-400" sub={t("hitch.tileFrontSub")} />
              <MetricTile align="center" tone="deep" size="sm" label={t("hitch.tileRear")} value={`-${wdh.rearRelievedLbs.toLocaleString()} lbs`} valueClass="text-sky-700 dark:text-sky-400" sub={t("hitch.tileRearSub", { inches: wdh.squatRecoveryInches })} />
              <MetricTile align="center" tone="deep" size="sm" label={t("hitch.tileTrailer")} value={`+${wdh.trailerTransferredLbs.toLocaleString()} lbs`} valueClass="text-teal-700 dark:text-teal-400" sub={t("hitch.tileTrailerSub")} />
            </div>

            <div className="pt-1">
              <button type="button" onClick={() => setShowAdvancedGeometry(!showAdvancedGeometry)} className="text-[11px] text-ink-subtle hover:text-ink-muted flex items-center gap-1 font-semibold transition-colors">
                <span>{showAdvancedGeometry ? t("hitch.advHide") : t("hitch.advShow")} {t("hitch.advLabel")}</span>
              </button>
              {showAdvancedGeometry && (
                <div className="mt-2 p-3 bg-surface-deep/70 rounded-lg border border-edge grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {[
                    { label: t("hitch.advWbLabel"), val: customWheelbase, min: 70, max: 200, floor: 60, fallback: 120, set: setCustomWheelbase, tip: t("hitch.advWbTip") },
                    { label: t("hitch.advOhLabel"), val: customOverhang, min: 20, max: 80, floor: 20, fallback: 45, set: setCustomOverhang, tip: t("hitch.advOhTip") },
                  ].map((g) => (
                    <div key={g.label}>
                      <label className="text-ink-muted font-semibold block mb-1">{g.label}</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={g.min}
                          max={g.max}
                          value={g.val}
                          onChange={(e) => g.set(Math.max(g.floor, parseInt(e.target.value, 10) || g.fallback))}
                          className="w-full bg-surface border border-edge-strong rounded px-2.5 py-1 text-ink font-bold text-xs"
                        />
                        <span className="text-ink-subtle text-xs">{t("hitch.advUnit")}</span>
                      </div>
                      <span className="text-xs text-ink-subtle block mt-0.5">{g.tip}</span>
                    </div>
                  ))}
                  <div className="sm:col-span-2 flex justify-end">
                    <Button
                      size="sm"
                      variant="light"
                      color="default"
                      className="text-[10px] h-6 px-2 text-ink-subtle"
                      onPress={() => {
                        setCustomWheelbase(defaultGeo.wheelbaseInches);
                        setCustomOverhang(defaultGeo.rearOverhangInches);
                      }}
                    >
                      {t("hitch.advReset", { type: vehicleTypeLabel, wb: defaultGeo.wheelbaseInches, oh: defaultGeo.rearOverhangInches })}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="p-3 bg-surface/30 rounded-xl border border-edge/60 text-xs text-ink-subtle flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <span>ℹ️ {t("hitch.disengagedBanner")}</span>
            <Button size="sm" variant="flat" color="primary" className="text-[11px] font-semibold h-6 px-2.5" onPress={() => setWdhEnabled(true)}>
              {t("hitch.simulateBtn")}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
