"use client";

import React, { useEffect, useState } from "react";
import { MicroGuideId } from "./guideCatalog";
import { useAutoCycle, usePlayableMotion } from "../../primitives/hooks";
import { PillTabStrip, RangeField, SurfacePanel } from "../../primitives/CorePrimitives";
import { useLocale, type MessageKey } from "@/app/lib/i18n";

/** Shared compact SVG wheel primitive */
const SvgWheel = ({ cx, cy, r = 18, hub = false }: { cx: number; cy: number; r?: number; hub?: boolean }) => (
  <>
    <circle cx={cx} cy={cy} r={r} fill="#0B1120" stroke="#64748B" strokeWidth={hub ? 4 : 3.5} />
    {hub && <circle cx={cx} cy={cy} r={8} fill="#1E293B" stroke="#475569" strokeWidth="2" />}
  </>
);

/** Shared vertical tape-measure callout primitive */
const SvgTape = ({ x, y1, y2, box, text }: { x: number; y1: number; y2: number; box: [number, number, number, number]; text: string }) => (
  <g>
    <line x1={x} y1={y1} x2={x} y2={y2} stroke="#2DD4BF" strokeWidth="2.5" />
    <line x1={x - 6} y1={y1} x2={x + 6} y2={y1} stroke="#2DD4BF" strokeWidth="2" />
    <line x1={x - 6} y1={y2} x2={x + 6} y2={y2} stroke="#2DD4BF" strokeWidth="2" />
    <rect x={box[0]} y={box[1]} width={box[2]} height={box[3]} rx="4" fill="#14B8A6" />
    <text x={box[0] + box[2] / 2} y={box[1] + box[3] - 5} textAnchor="middle" fill="#042F2E" fontSize="9.5" fontWeight="900">
      {text}
    </text>
  </g>
);

const SCAN_ZONES: {
  id: string;
  step: string;
  x: number;
  y: number;
  labelKey: MessageKey;
  badgeKey: MessageKey;
  locKey: MessageKey;
  stickerKey: MessageKey;
  tipKey: MessageKey;
  lines: { key: MessageKey; valueKey?: MessageKey; value?: string; accent?: boolean }[];
}[] = [
  {
    id: "door_jamb", step: "01", x: 248, y: 86,
    labelKey: "mg.scan.z1.label", badgeKey: "mg.scan.z1.badge", locKey: "mg.scan.z1.loc",
    stickerKey: "mg.scan.z1.sticker", tipKey: "mg.scan.z1.tip",
    lines: [
      { key: "mg.scan.z1.k1", value: "1,650 LBS", accent: true },
      { key: "mg.scan.z1.k2", valueKey: "mg.scan.z1.v2" },
      { key: "mg.scan.z1.k3", value: "7,050 / 3,800 LBS" },
    ],
  },
  {
    id: "rpo_qr", step: "02", x: 298, y: 88,
    labelKey: "mg.scan.z2.label", badgeKey: "mg.scan.z2.badge", locKey: "mg.scan.z2.loc",
    stickerKey: "mg.scan.z2.sticker", tipKey: "mg.scan.z2.tip",
    lines: [
      { key: "mg.scan.z2.k1", value: "53T / NHT / Z82", accent: true },
      { key: "mg.scan.z2.k2", value: "GT4 (3.73) / DMH (3.92)" },
      { key: "mg.scan.z2.k3", value: "JL1 / 67T / XHC" },
    ],
  },
  {
    id: "rear_hitch", step: "03", x: 78, y: 122,
    labelKey: "mg.scan.z3.label", badgeKey: "mg.scan.z3.badge", locKey: "mg.scan.z3.loc",
    stickerKey: "mg.scan.z3.sticker", tipKey: "mg.scan.z3.tip",
    lines: [
      { key: "mg.scan.z3.k1", value: "5,000 GTW / 500 TW" },
      { key: "mg.scan.z3.k2", value: "11,600 GTW / 1,160 TW", accent: true },
      { key: "mg.scan.z3.k3", valueKey: "mg.scan.z3.v3" },
    ],
  },
];

export function StickerScanGuide() {
  const { t } = useLocale();
  const { index, isPlaying, togglePlay, select } = useAutoCycle(SCAN_ZONES.length, 3600);
  const zone = SCAN_ZONES[index];
  const zoneLabel = t(zone.labelKey);

  return (
    <div className="space-y-4">
      <PillTabStrip
        asTabs
        ariaLabel={t("mg.scan.aria")}
        activeValue={index}
        onSelect={select}
        options={SCAN_ZONES.map((z, i) => ({ value: i, prefix: z.step, label: t(z.labelKey) }))}
        playToggle={{ isPlaying, onToggle: togglePlay, pauseLabel: t("mg.scan.pause"), playLabel: t("mg.scan.play") }}
      />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        <SurfacePanel variant="stage" className="md:col-span-7 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] text-ink-subtle mb-2">
            <span className="uppercase tracking-wider font-bold text-teal-700 dark:text-teal-400">{t("mg.scan.blueprint")}</span>
            <span className="font-mono">{t("mg.scan.zoneBadge", { step: zone.step })}</span>
          </div>

          <svg viewBox="0 0 460 175" className="w-full h-auto" role="img" aria-label={zoneLabel}>
            <line x1="20" y1="152" x2="440" y2="152" stroke="#1E293B" strokeWidth="2" strokeDasharray="6 6" />
            <path d="M 80 124 L 80 86 L 204 86 L 222 50 L 318 50 L 346 82 L 410 88 L 418 118 L 408 128 L 382 128 A 26 26 0 0 0 330 128 L 176 128 A 26 26 0 0 0 124 128 L 86 128 Z" fill="#0F172A" stroke="#334155" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M 228 58 L 266 58 L 266 84 L 214 84 Z M 274 58 L 312 58 L 336 84 L 274 84 Z" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
            <line x1="248" y1="58" x2="248" y2="124" stroke="#475569" strokeWidth="1.5" strokeDasharray="3 3" />
            <rect x="64" y="118" width="22" height="10" rx="2" fill="#1E293B" stroke="#2DD4BF" strokeWidth="1.5" />
            <SvgWheel cx={150} cy={128} r={21} hub />
            <SvgWheel cx={356} cy={128} r={21} hub />

            {SCAN_ZONES.map((z, idx) => {
              const active = idx === index;
              return (
                <g key={z.id} className="cursor-pointer" onClick={() => select(idx)}>
                  {active && (
                    <>
                      <circle cx={z.x} cy={z.y} r="24" fill="rgba(20, 184, 166, 0.14)" stroke="#2DD4BF" strokeWidth="1.5" strokeDasharray="4 3" />
                      <line x1={z.x} y1={z.y - 30} x2={z.x} y2={z.y + 30} stroke="#14B8A6" strokeOpacity="0.45" strokeWidth="1" />
                    </>
                  )}
                  <circle cx={z.x} cy={z.y} r={active ? 11 : 8} fill={active ? "#14B8A6" : "#1E293B"} stroke={active ? "#CCFBF1" : "#64748B"} strokeWidth="2" />
                  <text x={z.x} y={z.y + 3.5} textAnchor="middle" fill={active ? "#042F2E" : "#CBD5E1"} fontSize="9" fontWeight="800" fontFamily="monospace">
                    {idx + 1}
                  </text>
                </g>
              );
            })}
          </svg>

          <p className="text-xs text-ink-muted mt-2">
            <strong className="text-teal-700 dark:text-teal-300">{zoneLabel}:</strong> {t(zone.locKey)}
          </p>
        </SurfacePanel>

        <div className="md:col-span-5 bg-surface/90 rounded-xl border border-edge-strong/80 p-4 flex flex-col justify-between gap-3">
          <div>
            <span className="inline-block mb-2.5 text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/35">
              {t(zone.badgeKey)}
            </span>
            <div className="rounded-lg bg-surface-deep border border-edge-strong overflow-hidden">
              <div className="bg-surface-raised px-3 py-1.5 border-b border-edge-strong text-[10px] font-mono font-bold text-ink-muted tracking-wide">
                {t(zone.stickerKey)}
              </div>
              <div className="p-3 space-y-2.5 font-mono">
                {zone.lines.map((line) => (
                  <div key={line.key} className="flex flex-col gap-0.5">
                    <span className="text-[9px] text-ink-subtle">{t(line.key)}</span>
                    <span className={`text-xs font-bold ${line.accent ? "text-teal-700 dark:text-teal-300 bg-teal-500/15 border border-teal-500/30 rounded px-1.5 py-0.5 inline-block w-fit" : "text-ink"}`}>
                      {line.valueKey ? t(line.valueKey) : line.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p className="text-xs text-ink-muted leading-relaxed bg-surface-raised/60 p-2.5 rounded-lg border border-edge-strong/60">{t(zone.tipKey)}</p>
        </div>
      </div>
    </div>
  );
}

const SWAY_PRESETS: { key: MessageKey; value: number }[] = [
  { key: "mg.sway.p7", value: 7 },
  { key: "mg.sway.p12", value: 12 },
  { key: "mg.sway.p17", value: 17 },
];

export function TongueSwayGuide() {
  const { t } = useLocale();
  const { reducedMotion, isPlaying, togglePlay } = usePlayableMotion();
  const [tonguePct, setTonguePct] = useState(12);
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!isPlaying || reducedMotion) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      setPhase((p) => (p + dt * 4.2) % (Math.PI * 200));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, reducedMotion]);

  const isSway = tonguePct < 10;
  const isSquat = tonguePct > 15;
  const accentHex = isSway ? "#F43F5E" : isSquat ? "#FB923C" : "#14B8A6";
  const badgeStyle = isSway
    ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40"
    : isSquat
    ? "bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/40"
    : "bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/40";
  const trailerAngle = reducedMotion ? (isSway ? 11 : 0) : Math.sin(phase) * (isSway ? (10 - tonguePct) * 3.8 + 4 : 0.4);
  const cargoX = 128 + ((tonguePct - 6) / 12) * 96;

  return (
    <div className="space-y-4">
      <PillTabStrip
        activeValue={tonguePct}
        onSelect={setTonguePct}
        options={SWAY_PRESETS.map((p) => ({ label: t(p.key), value: p.value }))}
        playToggle={{ isPlaying, onToggle: togglePlay, pauseLabel: t("mg.sway.pause"), playLabel: t("mg.sway.play") }}
      />

      <SurfacePanel variant="stage">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-[11px] uppercase tracking-wider font-bold text-ink-subtle">{t("mg.sway.modelTitle")}</span>
          <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border tabular-nums ${badgeStyle}`}>
            {isSway ? t("mg.sway.risk", { pct: tonguePct }) : isSquat ? t("mg.sway.squat", { pct: tonguePct }) : t("mg.sway.optimal", { pct: tonguePct })}
          </span>
        </div>

        <svg viewBox="0 0 500 165" className="w-full h-auto" role="img" aria-label={t("mg.sway.modelTitle")}>
          <rect x="0" y="18" width="500" height="128" rx="8" fill="#0F172A" />
          <line x1="0" y1="26" x2="500" y2="26" stroke="#334155" strokeWidth="2" />
          <line x1="0" y1="138" x2="500" y2="138" stroke="#334155" strokeWidth="2" />
          <line x1="0" y1="82" x2="500" y2="82" stroke="#1E293B" strokeWidth="2" strokeDasharray="24 20" strokeDashoffset={reducedMotion ? 0 : (phase * 28) % 44} />

          <g transform={`translate(0, ${isSway ? -trailerAngle * 0.25 : 0})`}>
            <rect x="295" y="55" width="136" height="54" rx="11" fill="#1E293B" stroke={isSquat ? "#FB923C" : "#2DD4BF"} strokeWidth="2" />
            <rect x="355" y="61" width="38" height="42" rx="5" fill="#0F172A" stroke="#475569" strokeWidth="1.5" />
            <rect x="303" y="62" width="44" height="40" rx="3" fill="#0B1120" stroke="#334155" strokeWidth="1.5" />
            {isSquat && <text x="412" y="45" textAnchor="middle" fill="#FB923C" fontSize="9" fontWeight="700">{t("mg.sway.svgLightSteer")}</text>}
            <text x="364" y="124" textAnchor="middle" fill="#94A3B8" fontSize="9" fontWeight="700">{t("mg.sway.svgTowVeh")}</text>
          </g>

          <circle cx="285" cy="82" r="5" fill="#2DD4BF" stroke="#0B1120" strokeWidth="2" />
          <g transform={`rotate(${trailerAngle}, 285, 82)`}>
            <path d="M 285 82 L 248 64 M 285 82 L 248 100" stroke="#CBD5E1" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="108" y="56" width="142" height="52" rx="8" fill="#162033" stroke={accentHex} strokeWidth="2.5" />
            <line x1="178" y1="51" x2="178" y2="113" stroke="#64748B" strokeWidth="3" />
            <rect x="169" y="48" width="18" height="6" rx="2" fill="#475569" />
            <rect x="169" y="110" width="18" height="6" rx="2" fill="#475569" />
            <text x="178" y="42" textAnchor="middle" fill="#64748B" fontSize="8" fontWeight="700">{t("mg.sway.svgAxle")}</text>
            <rect x={cargoX - 18} y="68" width="36" height="28" rx="5" fill={accentHex} fillOpacity="0.88" />
            <text x={cargoX} y="85" textAnchor="middle" fill="#070C17" fontSize="8.5" fontWeight="900">{t("mg.sway.svgLoad")}</text>
            {isSway && (
              <path d="M 94 64 L 94 42 M 88 48 L 94 42 L 100 48 M 94 100 L 94 122 M 88 116 L 94 122 L 100 116" stroke="#FB7185" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            )}
          </g>
        </svg>

        <div className="mt-3 pt-3 border-t border-edge">
          <RangeField
            id="guide-tw-slider"
            label={t("guides.swaySlider")}
            valueLabel={t("mg.sway.valueLabel", { pct: tonguePct })}
            value={tonguePct}
            min={6}
            max={18}
            step={1}
            onChange={setTonguePct}
            footer={
              <div className="flex justify-between text-[10px] text-ink-subtle font-medium mt-1">
                <span className="text-rose-700 dark:text-rose-400">{t("mg.sway.tickLow")}</span>
                <span className="text-teal-700 dark:text-teal-300 font-bold">{t("mg.sway.tickMid")}</span>
                <span className="text-orange-700 dark:text-orange-300">{t("mg.sway.tickHigh")}</span>
              </div>
            }
          />
        </div>
      </SurfacePanel>
    </div>
  );
}

const WDH_STEPS: { step: string; titleKey: MessageKey; tabKey: MessageKey; detailKey: MessageKey; calloutKey: MessageKey }[] = [
  { step: "01", titleKey: "mg.wdh.s1.title", tabKey: "mg.wdh.s1.tab", detailKey: "mg.wdh.s1.detail", calloutKey: "mg.wdh.s1.callout" },
  { step: "02", titleKey: "mg.wdh.s2.title", tabKey: "mg.wdh.s2.tab", detailKey: "mg.wdh.s2.detail", calloutKey: "mg.wdh.s2.callout" },
  { step: "03", titleKey: "mg.wdh.s3.title", tabKey: "mg.wdh.s3.tab", detailKey: "mg.wdh.s3.detail", calloutKey: "mg.wdh.s3.callout" },
];

export function HitchWdhGuide() {
  const { t } = useLocale();
  const { index: stepIdx, isPlaying, togglePlay, select } = useAutoCycle(WDH_STEPS.length, 4000);
  const current = WDH_STEPS[stepIdx];
  const stepTitle = t(current.titleKey);

  return (
    <div className="space-y-4">
      <PillTabStrip
        asTabs
        ariaLabel={t("mg.wdh.aria")}
        activeValue={stepIdx}
        onSelect={select}
        options={WDH_STEPS.map((st, i) => ({ value: i, prefix: st.step, label: t(st.tabKey) }))}
        playToggle={{ isPlaying, onToggle: togglePlay, pauseLabel: t("mg.wdh.pause"), playLabel: t("mg.wdh.play") }}
      />

      <SurfacePanel variant="stage">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-xs font-bold text-ink">{stepTitle}</span>
          <span className="text-[11px] font-mono font-bold text-teal-700 dark:text-teal-300 bg-teal-500/15 border border-teal-500/35 px-2.5 py-0.5 rounded-md">
            {t(current.calloutKey)}
          </span>
        </div>

        <svg viewBox="0 0 520 170" className="w-full h-auto" role="img" aria-label={stepTitle}>
          <line x1="16" y1="146" x2="504" y2="146" stroke="#334155" strokeWidth="2.5" />
          <g transform={`translate(0, ${stepIdx === 1 ? 5 : 0})`}>
            <path d="M 38 118 L 46 84 L 94 78 L 116 52 L 184 52 L 198 82 L 222 82 L 222 118 Z" fill="#0F172A" stroke="#475569" strokeWidth="2" strokeLinejoin="round" />
            <SvgWheel cx={84} cy={126} />
            <SvgWheel cx={190} cy={126} />
            <rect x="218" y="98" width="24" height="12" rx="2" fill="#1E293B" stroke={stepIdx === 1 ? "#2DD4BF" : "#64748B"} strokeWidth="2" />
          </g>

          <path d={`M 242 ${stepIdx === 1 ? 109 : 104} L 258 ${stepIdx === 1 ? 109 : 104} L 258 114 L 274 114`} fill="none" stroke="#2DD4BF" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="274" cy="110" r="5" fill="#F8FAFC" stroke="#14B8A6" strokeWidth="2" />

          {stepIdx === 2 && (
            <g>
              <path d="M 262 117 Q 295 130 330 116" fill="none" stroke="#2DD4BF" strokeWidth="4" strokeLinecap="round" />
              <path d="M 84 22 L 84 46 M 77 39 L 84 46 L 91 39" stroke="#2DD4BF" strokeWidth="3" fill="none" strokeLinecap="round" />
              <text x="84" y="16" textAnchor="middle" fill="#2DD4BF" fontSize="9.5" fontWeight="800">{t("mg.wdh.svgFalr")}</text>
              <path d="M 230 88 L 230 66 M 224 73 L 230 66 L 236 73" stroke="#5EEAD4" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            </g>
          )}

          <line x1="274" y1="114" x2="340" y2="114" stroke="#CBD5E1" strokeWidth="5" strokeLinecap="round" />
          <path d="M 332 114 L 348 52 Q 354 44 374 44 L 468 44 Q 478 44 478 56 L 478 114 Z" fill="#162033" stroke={stepIdx === 0 ? "#2DD4BF" : "#475569"} strokeWidth="2" />
          <rect x="374" y="60" width="44" height="24" rx="4" fill="#0B1120" stroke="#334155" strokeWidth="1.5" />
          <SvgWheel cx={408} cy={126} />

          {stepIdx === 0 && (
            <>
              <SvgTape x={294} y1={114} y2={146} box={[252, 122, 38, 16]} text='C: 17.5"' />
              <rect x="366" y="22" width="76" height="16" rx="8" fill="#0F172A" stroke="#2DD4BF" strokeWidth="1.5" />
              <circle cx="404" cy="30" r="3.5" fill="#2DD4BF" />
              <text x="404" y="16" textAnchor="middle" fill="#5EEAD4" fontSize="9" fontWeight="700">{t("mg.wdh.svgFrame")}</text>
            </>
          )}
          {stepIdx === 1 && <SvgTape x={230} y1={103} y2={146} box={[170, 64, 124, 18]} text={t("mg.wdh.svgSquat")} />}
        </svg>

        <p className="text-xs text-ink-muted leading-relaxed mt-3 pt-3 border-t border-edge">{t(current.detailKey)}</p>
      </SurfacePanel>
    </div>
  );
}

const PAYLOAD_SCENARIOS: { id: string; labelKey: MessageKey; trailer: number; cab: number; activeClass: string }[] = [
  { id: "trap", labelKey: "mg.trap.scen1", trailer: 9000, cab: 850, activeClass: "bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/50" },
  { id: "safe", labelKey: "mg.trap.scen2", trailer: 6500, cab: 650, activeClass: "bg-teal-500/20 text-teal-700 dark:text-teal-300 border border-teal-400/60" },
];

export function PayloadTrapGuide() {
  const { t } = useLocale();
  const [trailerLbs, setTrailerLbs] = useState(9000);
  const [cabCargoLbs, setCabCargoLbs] = useState(850);

  const maxTowLbs = 10000;
  const maxPayloadLbs = 1650;
  const wdhHardwareLbs = 100;
  const tongueLbs = Math.round(trailerLbs * 0.12);
  const totalPayloadUsed = cabCargoLbs + wdhHardwareLbs + tongueLbs;
  const payloadPct = Math.round((totalPayloadUsed / maxPayloadLbs) * 100);
  const towPct = Math.round((trailerLbs / maxTowLbs) * 100);
  const payloadOver = totalPayloadUsed - maxPayloadLbs;
  const activeScenario = PAYLOAD_SCENARIOS.find((s) => s.trailer === trailerLbs && s.cab === cabCargoLbs)?.id ?? "";

  return (
    <div className="space-y-4">
      <PillTabStrip
        activeValue={activeScenario}
        onSelect={(id) => {
          const s = PAYLOAD_SCENARIOS.find((x) => x.id === id);
          if (s) {
            setTrailerLbs(s.trailer);
            setCabCargoLbs(s.cab);
          }
        }}
        options={PAYLOAD_SCENARIOS.map((s) => ({ value: s.id, label: t(s.labelKey), activeClass: s.activeClass }))}
      />

      <SurfacePanel variant="stage" className="space-y-4">
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-bold text-ink-muted">{t("mg.trap.bar1")}</span>
            <span className={`font-mono font-bold tabular-nums ${trailerLbs <= 8000 ? "text-teal-700 dark:text-teal-300" : "text-orange-700 dark:text-orange-300"}`}>
              {trailerLbs.toLocaleString()} lbs ({towPct}%)
            </span>
          </div>
          <div className="relative h-5 w-full rounded-full bg-surface border border-edge-strong overflow-hidden">
            <div className={`h-full transition-all duration-300 ${trailerLbs <= 8000 ? "bg-teal-500" : "bg-orange-500"}`} style={{ width: `${Math.min(100, towPct)}%` }} />
            <div className="absolute top-0 bottom-0 w-0.5 bg-white" style={{ left: "80%" }} title={t("mg.trap.bar1Limit")} />
          </div>
          <div className="flex justify-between text-[10px] text-ink-subtle mt-1">
            <span>0 lbs</span>
            <span className="text-teal-700 dark:text-teal-300 font-semibold">{t("mg.trap.bar1Limit")}</span>
            <span>10,000 lbs</span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-bold text-ink">{t("mg.trap.bar2")}</span>
            <span className={`font-mono font-extrabold tabular-nums ${payloadOver > 0 ? "text-rose-700 dark:text-rose-400" : "text-teal-700 dark:text-teal-300"}`}>
              {totalPayloadUsed.toLocaleString()} / 1,650 lbs ({payloadPct}%)
            </span>
          </div>
          <div className="h-6 w-full rounded-full bg-surface border border-edge-strong overflow-hidden flex">
            <div className="h-full bg-sky-500 transition-all duration-300 flex items-center justify-center text-[9px] font-bold text-slate-950 truncate px-1" style={{ width: `${Math.min(100, (cabCargoLbs / maxPayloadLbs) * 100)}%` }}>
              {t("mg.trap.cab", { lbs: cabCargoLbs })}
            </div>
            <div className="h-full bg-slate-400 transition-all duration-300" style={{ width: `${Math.min(20, (wdhHardwareLbs / maxPayloadLbs) * 100)}%` }} />
            <div className={`h-full transition-all duration-300 flex items-center justify-center text-[9px] font-extrabold truncate px-1 ${payloadOver > 0 ? "bg-rose-500 text-white" : "bg-teal-400 text-slate-950"}`} style={{ width: `${Math.min(100, (tongueLbs / maxPayloadLbs) * 100)}%` }}>
              {t("mg.trap.tongue", { lbs: tongueLbs })}
            </div>
          </div>
          <div className="mt-2 p-2.5 rounded-lg text-xs font-medium border bg-surface/80 border-edge-strong/80">
            {payloadOver > 0 ? (
              <span className="text-rose-700 dark:text-rose-300">
                <strong>{t("mg.trap.triggeredPre")}</strong>{" "}
                <strong className="text-rose-700 dark:text-rose-200 underline">+{payloadOver.toLocaleString()} lbs</strong>.
              </span>
            ) : (
              <span className="text-teal-700 dark:text-teal-300">
                <strong>{t("mg.trap.clearedPre")}</strong>{" "}
                <strong className="text-ink">{Math.abs(payloadOver).toLocaleString()} lbs</strong> {t("mg.trap.clearedPost")}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-edge">
          <RangeField id="guide-trailer-wt" label={t("guides.trailerWt")} valueLabel={`${trailerLbs.toLocaleString()} lbs`} value={trailerLbs} min={4000} max={10000} step={250} onChange={setTrailerLbs} />
          <RangeField id="guide-cab-wt" label={t("guides.cabWt")} valueLabel={`${cabCargoLbs.toLocaleString()} lbs`} value={cabCargoLbs} min={200} max={1100} step={50} onChange={setCabCargoLbs} />
        </div>
      </SurfacePanel>
    </div>
  );
}

const GUIDE_COMPONENTS: Record<MicroGuideId, React.FC> = {
  "sticker-scan": StickerScanGuide,
  "tongue-sway": TongueSwayGuide,
  "hitch-wdh": HitchWdhGuide,
  "payload-trap": PayloadTrapGuide,
};

export function MicroGuideRenderer({ guideId }: { guideId: MicroGuideId }) {
  const Component = GUIDE_COMPONENTS[guideId];
  return <Component />;
}
