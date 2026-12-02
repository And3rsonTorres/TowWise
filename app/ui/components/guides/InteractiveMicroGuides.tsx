"use client";

import React, { useEffect, useState } from "react";
import { MicroGuideId } from "./guideCatalog";
import { useAutoCycle, usePlayableMotion } from "../../primitives/hooks";
import { PillTabStrip, RangeField, SurfacePanel } from "../../primitives/CorePrimitives";
import { useLocale } from "@/app/lib/i18n";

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

const SCAN_ZONES = [
  {
    id: "door_jamb", step: "01", label: "Driver Door-Jamb", x: 248, y: 86, badge: "Payload + Axle Code",
    location: "Open driver door → inspect B-pillar yellow & white labels",
    stickerTitle: "TIRE AND LOADING INFORMATION",
    lines: [
      { key: "COMBINED WEIGHT OF OCCUPANTS & CARGO", value: "1,650 LBS", accent: true },
      { key: "CERTIFICATION AXLE CODE", value: "L6 (3.73 e-Lock)" },
      { key: "GVWR / REAR GAWR", value: "7,050 / 3,800 LBS" },
    ],
    tip: "This yellow label is unique to your VIN's factory options. It overrides generic brochure payload figures.",
  },
  {
    id: "rpo_qr", step: "02", label: "Glovebox RPO / QR", x: 298, y: 88, badge: "Factory Tow Codes",
    location: "Inside glovebox door (GM/Ram) or Monroney window sticker",
    stickerTitle: "SERVICE PARTS IDENTIFICATION (RPO / SPID)",
    lines: [
      { key: "MAX TRAILER TOW PKG", value: "53T / NHT / Z82", accent: true },
      { key: "AXLE RATIO CODE", value: "GT4 (3.73) / DMH (3.92)" },
      { key: "INTEGRATED BRAKE CTRL", value: "JL1 / 67T / XHC" },
    ],
    tip: "Scanning or typing one 3-character OEM code immediately separates base 5,000 lb trims from 11,000+ lb Tow Package builds.",
  },
  {
    id: "rear_hitch", step: "03", label: "Hitch & 7-Pin Plug", x: 78, y: 122, badge: "Hardware Verification",
    location: "Rear bumper underside receiver stamp + wiring connector",
    stickerTitle: "RECEIVER RATING STAMP & WIRING",
    lines: [
      { key: "WEIGHT CARRYING MAX", value: "5,000 GTW / 500 TW" },
      { key: "WEIGHT DISTRIBUTING MAX", value: "11,600 GTW / 1,160 TW", accent: true },
      { key: "CONNECTOR TYPE", value: "7-Pin RV Blade (Elec Brakes)" },
    ],
    tip: "A 7-pin round blade plug confirms electric trailer brake wiring; a 4-pin flat plug alone only powers lights.",
  },
] as const;

export function StickerScanGuide() {
  const { index, isPlaying, togglePlay, select } = useAutoCycle(SCAN_ZONES.length, 3600);
  const zone = SCAN_ZONES[index];

  return (
    <div className="space-y-4">
      <PillTabStrip
        asTabs
        ariaLabel="Vehicle scan locations"
        activeValue={index}
        onSelect={select}
        options={SCAN_ZONES.map((z, i) => ({ value: i, prefix: z.step, label: z.label }))}
        playToggle={{ isPlaying, onToggle: togglePlay, pauseLabel: "Pause tour", playLabel: "Play tour" }}
      />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        <SurfacePanel variant="stage" className="md:col-span-7 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] text-ink-subtle mb-2">
            <span className="uppercase tracking-wider font-bold text-teal-700 dark:text-teal-400">Vehicle Scan Blueprint</span>
            <span className="font-mono">ZONE {zone.step} / 03</span>
          </div>

          <svg viewBox="0 0 460 175" className="w-full h-auto" role="img" aria-label={`Pickup blueprint highlighting ${zone.label}`}>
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
            <strong className="text-teal-700 dark:text-teal-300">{zone.label}:</strong> {zone.location}
          </p>
        </SurfacePanel>

        <div className="md:col-span-5 bg-surface/90 rounded-xl border border-edge-strong/80 p-4 flex flex-col justify-between gap-3">
          <div>
            <span className="inline-block mb-2.5 text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/35">
              {zone.badge}
            </span>
            <div className="rounded-lg bg-surface-deep border border-edge-strong overflow-hidden">
              <div className="bg-surface-raised px-3 py-1.5 border-b border-edge-strong text-[10px] font-mono font-bold text-ink-muted tracking-wide">
                {zone.stickerTitle}
              </div>
              <div className="p-3 space-y-2.5 font-mono">
                {zone.lines.map((line) => (
                  <div key={line.key} className="flex flex-col gap-0.5">
                    <span className="text-[9px] text-ink-subtle">{line.key}</span>
                    <span className={`text-xs font-bold ${"accent" in line && line.accent ? "text-teal-700 dark:text-teal-300 bg-teal-500/15 border border-teal-500/30 rounded px-1.5 py-0.5 inline-block w-fit" : "text-ink"}`}>
                      {line.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p className="text-xs text-ink-muted leading-relaxed bg-surface-raised/60 p-2.5 rounded-lg border border-edge-strong/60">{zone.tip}</p>
        </div>
      </div>
    </div>
  );
}

const SWAY_PRESETS = [
  { label: "7% Sway Risk", value: 7 },
  { label: "12% Sweet Spot", value: 12 },
  { label: "17% Rear Squat", value: 17 },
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
        options={SWAY_PRESETS}
        playToggle={{ isPlaying, onToggle: togglePlay, pauseLabel: "Pause road sim", playLabel: "Play road sim" }}
      />

      <SurfacePanel variant="stage">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-[11px] uppercase tracking-wider font-bold text-ink-subtle">Top-Down 65 MPH Stability Model</span>
          <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border tabular-nums ${badgeStyle}`}>
            {isSway ? `⚠ ${tonguePct}% TW — High-Speed Sway Risk` : isSquat ? `⚠ ${tonguePct}% TW — Rear Squat & Light Steering` : `✓ ${tonguePct}% TW — Optimal Tracking`}
          </span>
        </div>

        <svg viewBox="0 0 500 165" className="w-full h-auto" role="img" aria-label={`Top-down highway trailer stability simulation at ${tonguePct}% tongue weight`}>
          <rect x="0" y="18" width="500" height="128" rx="8" fill="#0F172A" />
          <line x1="0" y1="26" x2="500" y2="26" stroke="#334155" strokeWidth="2" />
          <line x1="0" y1="138" x2="500" y2="138" stroke="#334155" strokeWidth="2" />
          <line x1="0" y1="82" x2="500" y2="82" stroke="#1E293B" strokeWidth="2" strokeDasharray="24 20" strokeDashoffset={reducedMotion ? 0 : (phase * 28) % 44} />

          <g transform={`translate(0, ${isSway ? -trailerAngle * 0.25 : 0})`}>
            <rect x="295" y="55" width="136" height="54" rx="11" fill="#1E293B" stroke={isSquat ? "#FB923C" : "#2DD4BF"} strokeWidth="2" />
            <rect x="355" y="61" width="38" height="42" rx="5" fill="#0F172A" stroke="#475569" strokeWidth="1.5" />
            <rect x="303" y="62" width="44" height="40" rx="3" fill="#0B1120" stroke="#334155" strokeWidth="1.5" />
            {isSquat && <text x="412" y="45" textAnchor="middle" fill="#FB923C" fontSize="9" fontWeight="700">Light Front Steer</text>}
            <text x="364" y="124" textAnchor="middle" fill="#94A3B8" fontSize="9" fontWeight="700">TOW VEHICLE (65 MPH →)</text>
          </g>

          <circle cx="285" cy="82" r="5" fill="#2DD4BF" stroke="#0B1120" strokeWidth="2" />
          <g transform={`rotate(${trailerAngle}, 285, 82)`}>
            <path d="M 285 82 L 248 64 M 285 82 L 248 100" stroke="#CBD5E1" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="108" y="56" width="142" height="52" rx="8" fill="#162033" stroke={accentHex} strokeWidth="2.5" />
            <line x1="178" y1="51" x2="178" y2="113" stroke="#64748B" strokeWidth="3" />
            <rect x="169" y="48" width="18" height="6" rx="2" fill="#475569" />
            <rect x="169" y="110" width="18" height="6" rx="2" fill="#475569" />
            <text x="178" y="42" textAnchor="middle" fill="#64748B" fontSize="8" fontWeight="700">AXLE</text>
            <rect x={cargoX - 18} y="68" width="36" height="28" rx="5" fill={accentHex} fillOpacity="0.88" />
            <text x={cargoX} y="85" textAnchor="middle" fill="#070C17" fontSize="8.5" fontWeight="900">LOAD</text>
            {isSway && (
              <path d="M 94 64 L 94 42 M 88 48 L 94 42 L 100 48 M 94 100 L 94 122 M 88 116 L 94 122 L 100 116" stroke="#FB7185" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            )}
          </g>
        </svg>

        <div className="mt-3 pt-3 border-t border-edge">
          <RangeField
            id="guide-tw-slider"
            label={t("guides.swaySlider")}
            valueLabel={`${tonguePct}% of Gross Trailer Weight`}
            value={tonguePct}
            min={6}
            max={18}
            step={1}
            onChange={setTonguePct}
            footer={
              <div className="flex justify-between text-[10px] text-ink-subtle font-medium mt-1">
                <span className="text-rose-700 dark:text-rose-400">6–9%: Tail-Heavy (Whip / Sway)</span>
                <span className="text-teal-700 dark:text-teal-300 font-bold">10–15%: Sweet Spot (12%)</span>
                <span className="text-orange-700 dark:text-orange-300">16–18%: Nose-Heavy (Squat)</span>
              </div>
            }
          />
        </div>
      </SurfacePanel>
    </div>
  );
}

const WDH_STEPS = [
  {
    step: "01", title: "Level Trailer → Measure Coupler (C)",
    detail: "Park on flat concrete, crank the tongue jack until the trailer frame reads level, then measure ground to the bottom inside of the coupler (typically ~17.5 in).",
    callout: "C = 17.5 in (Level Frame)",
  },
  {
    step: "02", title: "Measure Receiver Roof (H) − Squat",
    detail: "Measure ground to the top inside edge of your vehicle's receiver tube (e.g. 21.0 in), then subtract ~1.25 in for rear suspension squat under loaded tongue weight.",
    callout: 'H (21.0") − Squat (1.25") = 19.75" → 2" Drop Mount',
  },
  {
    step: "03", title: "Tension WDH Trunnion Bars (FALR)",
    detail: "Over 5,000 lbs GTW (or 500 lbs TW), tensioning spring bars lifts the sagging rear hitch and restores 50%–100% of lost steering load back onto the front axle.",
    callout: "FALR 65%: +260 lbs restored to Front Steer Axle",
  },
] as const;

export function HitchWdhGuide() {
  const { index: stepIdx, isPlaying, togglePlay, select } = useAutoCycle(WDH_STEPS.length, 4000);
  const current = WDH_STEPS[stepIdx];

  return (
    <div className="space-y-4">
      <PillTabStrip
        asTabs
        ariaLabel="Hitch measurement steps"
        activeValue={stepIdx}
        onSelect={select}
        options={WDH_STEPS.map((st, i) => ({ value: i, prefix: st.step, label: st.title.split("→")[0].trim() }))}
        playToggle={{ isPlaying, onToggle: togglePlay, pauseLabel: "Pause steps", playLabel: "Play steps" }}
      />

      <SurfacePanel variant="stage">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-xs font-bold text-ink">{current.title}</span>
          <span className="text-[11px] font-mono font-bold text-teal-700 dark:text-teal-300 bg-teal-500/15 border border-teal-500/35 px-2.5 py-0.5 rounded-md">
            {current.callout}
          </span>
        </div>

        <svg viewBox="0 0 520 170" className="w-full h-auto" role="img" aria-label={`Diagram showing ${current.title}`}>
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
              <text x="84" y="16" textAnchor="middle" fill="#2DD4BF" fontSize="9.5" fontWeight="800">+FALR STEER RESTORED</text>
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
              <text x="404" y="16" textAnchor="middle" fill="#5EEAD4" fontSize="9" fontWeight="700">FRAME LEVEL 0.0°</text>
            </>
          )}
          {stepIdx === 1 && <SvgTape x={230} y1={103} y2={146} box={[174, 64, 114, 18]} text='H: 21" − 1.25" SQUAT' />}
        </svg>

        <p className="text-xs text-ink-muted leading-relaxed mt-3 pt-3 border-t border-edge">{current.detail}</p>
      </SurfacePanel>
    </div>
  );
}

const PAYLOAD_SCENARIOS = [
  { id: "trap", label: "⚠ Brochure Trap (9,000 lb Trailer)", trailer: 9000, cab: 850, activeClass: "bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/50" },
  { id: "safe", label: "✓ Safe 80% Setup (6,500 lb Trailer)", trailer: 6500, cab: 650, activeClass: "bg-teal-500/20 text-teal-700 dark:text-teal-300 border border-teal-400/60" },
] as const;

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
        options={PAYLOAD_SCENARIOS.map((s) => ({ value: s.id, label: s.label, activeClass: s.activeClass }))}
      />

      <SurfacePanel variant="stage" className="space-y-4">
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-bold text-ink-muted">1. Brochure Max Tow Rating (10,000 lbs)</span>
            <span className={`font-mono font-bold tabular-nums ${trailerLbs <= 8000 ? "text-teal-700 dark:text-teal-300" : "text-orange-700 dark:text-orange-300"}`}>
              {trailerLbs.toLocaleString()} lbs ({towPct}%)
            </span>
          </div>
          <div className="relative h-5 w-full rounded-full bg-surface border border-edge-strong overflow-hidden">
            <div className={`h-full transition-all duration-300 ${trailerLbs <= 8000 ? "bg-teal-500" : "bg-orange-500"}`} style={{ width: `${Math.min(100, towPct)}%` }} />
            <div className="absolute top-0 bottom-0 w-0.5 bg-white" style={{ left: "80%" }} title="80% Safe Continuous Limit (8,000 lbs)" />
          </div>
          <div className="flex justify-between text-[10px] text-ink-subtle mt-1">
            <span>0 lbs</span>
            <span className="text-teal-700 dark:text-teal-300 font-semibold">▲ 80% Safe Ceiling (8,000 lbs)</span>
            <span>10,000 lbs</span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-bold text-ink">2. Door-Jamb Payload Limit (1,650 lbs)</span>
            <span className={`font-mono font-extrabold tabular-nums ${payloadOver > 0 ? "text-rose-700 dark:text-rose-400" : "text-teal-700 dark:text-teal-300"}`}>
              {totalPayloadUsed.toLocaleString()} / 1,650 lbs ({payloadPct}%)
            </span>
          </div>
          <div className="h-6 w-full rounded-full bg-surface border border-edge-strong overflow-hidden flex">
            <div className="h-full bg-sky-500 transition-all duration-300 flex items-center justify-center text-[9px] font-bold text-slate-950 truncate px-1" style={{ width: `${Math.min(100, (cabCargoLbs / maxPayloadLbs) * 100)}%` }}>
              Cab {cabCargoLbs}
            </div>
            <div className="h-full bg-slate-400 transition-all duration-300" style={{ width: `${Math.min(20, (wdhHardwareLbs / maxPayloadLbs) * 100)}%` }} />
            <div className={`h-full transition-all duration-300 flex items-center justify-center text-[9px] font-extrabold truncate px-1 ${payloadOver > 0 ? "bg-rose-500 text-white" : "bg-teal-400 text-slate-950"}`} style={{ width: `${Math.min(100, (tongueLbs / maxPayloadLbs) * 100)}%` }}>
              Tongue {tongueLbs}
            </div>
          </div>
          <div className="mt-2 p-2.5 rounded-lg text-xs font-medium border bg-surface/80 border-edge-strong/80">
            {payloadOver > 0 ? (
              <span className="text-rose-700 dark:text-rose-300">
                <strong>Payload Trap Triggered:</strong> Even though the trailer is below 10,000 lbs, you exceed door-jamb payload by{" "}
                <strong className="text-rose-700 dark:text-rose-200 underline">+{payloadOver.toLocaleString()} lbs</strong>.
              </span>
            ) : (
              <span className="text-teal-700 dark:text-teal-300">
                <strong>Cleared Safe Margin:</strong>{" "}
                <strong className="text-ink">{Math.abs(payloadOver).toLocaleString()} lbs</strong> of payload headroom remaining and inside the 80% continuous cooling/braking buffer.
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
