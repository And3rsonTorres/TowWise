"use client";

import React, { useEffect, useState, useRef } from "react";
import { MicroGuideId } from "./guideCatalog";

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return reduced;
}

/* ============================================================================
 * GUIDE 1: Door-Jamb, RPO & Hitch Scan Guide
 * ========================================================================== */
type ScanZoneId = "door_jamb" | "rpo_qr" | "rear_hitch";

const SCAN_ZONES: {
  id: ScanZoneId;
  step: string;
  label: string;
  x: number;
  y: number;
  badge: string;
  location: string;
  stickerTitle: string;
  lines: { key: string; value: string; accent?: boolean }[];
  tip: string;
}[] = [
  {
    id: "door_jamb",
    step: "01",
    label: "Driver Door-Jamb",
    x: 248,
    y: 86,
    badge: "Payload + Axle Code",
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
    id: "rpo_qr",
    step: "02",
    label: "Glovebox RPO / QR",
    x: 298,
    y: 88,
    badge: "Factory Tow Codes",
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
    id: "rear_hitch",
    step: "03",
    label: "Hitch & 7-Pin Plug",
    x: 78,
    y: 122,
    badge: "Hardware Verification",
    location: "Rear bumper underside receiver stamp + wiring connector",
    stickerTitle: "RECEIVER RATING STAMP & WIRING",
    lines: [
      { key: "WEIGHT CARRYING MAX", value: "5,000 GTW / 500 TW" },
      { key: "WEIGHT DISTRIBUTING MAX", value: "11,600 GTW / 1,160 TW", accent: true },
      { key: "CONNECTOR TYPE", value: "7-Pin RV Blade (Elec Brakes)" },
    ],
    tip: "A 7-pin round blade plug confirms electric trailer brake wiring; a 4-pin flat plug alone only powers lights.",
  },
];

export function StickerScanGuide() {
  const reducedMotion = usePrefersReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (reducedMotion) {
      setIsPlaying(false);
    }
  }, [reducedMotion]);

  useEffect(() => {
    if (!isPlaying || reducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SCAN_ZONES.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [isPlaying, reducedMotion]);

  const zone = SCAN_ZONES[activeIndex];

  return (
    <div className="space-y-4">
      {/* Control bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Vehicle scan locations">
          {SCAN_ZONES.map((z, idx) => (
            <button
              key={z.id}
              type="button"
              role="tab"
              aria-selected={idx === activeIndex}
              onClick={() => {
                setActiveIndex(idx);
                setIsPlaying(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${
                idx === activeIndex
                  ? "bg-teal-500/20 text-teal-300 border border-teal-400/60"
                  : "bg-slate-800/80 text-slate-300 border border-slate-700 hover:text-white"
              }`}
            >
              <span className="font-mono mr-1.5 text-teal-400">{z.step}</span>
              {z.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setIsPlaying((p) => !p)}
          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-slate-200 border border-slate-700 hover:border-teal-500/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
        >
          {isPlaying ? "Pause tour" : "Play tour"}
        </button>
      </div>

      {/* Vehicle Blueprint + Magnified Sticker Split */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        {/* Left: Telemetry Vehicle Silhouette */}
        <div className="md:col-span-7 bg-[#070C17] rounded-xl border border-slate-800 p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
            <span className="uppercase tracking-wider font-bold text-teal-400">
              Vehicle Scan Blueprint
            </span>
            <span className="font-mono text-slate-400">ZONE {zone.step} / 03</span>
          </div>

          <svg
            viewBox="0 0 460 175"
            className="w-full h-auto"
            role="img"
            aria-label={`Pickup blueprint highlighting ${zone.label}`}
          >
            {/* Ground horizon */}
            <line
              x1="20"
              y1="152"
              x2="440"
              y2="152"
              stroke="#1E293B"
              strokeWidth="2"
              strokeDasharray="6 6"
            />

            {/* Pickup Truck Clean Silhouette (facing right) */}
            <path
              d="M 80 124 L 80 86 L 204 86 L 222 50 L 318 50 L 346 82 L 410 88 L 418 118 L 408 128 L 382 128 A 26 26 0 0 0 330 128 L 176 128 A 26 26 0 0 0 124 128 L 86 128 Z"
              fill="#0F172A"
              stroke="#334155"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {/* Cabin windows */}
            <path
              d="M 228 58 L 266 58 L 266 84 L 214 84 Z"
              fill="#1E293B"
              stroke="#475569"
              strokeWidth="1.5"
            />
            <path
              d="M 274 58 L 312 58 L 336 84 L 274 84 Z"
              fill="#1E293B"
              stroke="#475569"
              strokeWidth="1.5"
            />
            {/* B-pillar seam highlight */}
            <line x1="248" y1="58" x2="248" y2="124" stroke="#475569" strokeWidth="1.5" strokeDasharray="3 3" />
            {/* Rear receiver hitch */}
            <rect x="64" y="118" width="22" height="10" rx="2" fill="#1E293B" stroke="#2DD4BF" strokeWidth="1.5" />
            {/* Wheels */}
            <circle cx="150" cy="128" r="21" fill="#0B1120" stroke="#64748B" strokeWidth="4" />
            <circle cx="150" cy="128" r="8" fill="#1E293B" stroke="#475569" strokeWidth="2" />
            <circle cx="356" cy="128" r="21" fill="#0B1120" stroke="#64748B" strokeWidth="4" />
            <circle cx="356" cy="128" r="8" fill="#1E293B" stroke="#475569" strokeWidth="2" />

            {/* Hotspot Markers */}
            {SCAN_ZONES.map((z, idx) => {
              const active = idx === activeIndex;
              return (
                <g
                  key={z.id}
                  className="cursor-pointer"
                  onClick={() => {
                    setActiveIndex(idx);
                    setIsPlaying(false);
                  }}
                >
                  {active && (
                    <>
                      <circle
                        cx={z.x}
                        cy={z.y}
                        r="24"
                        fill="rgba(20, 184, 166, 0.14)"
                        stroke="#2DD4BF"
                        strokeWidth="1.5"
                        strokeDasharray="4 3"
                      />
                      <line
                        x1={z.x}
                        y1={z.y - 30}
                        x2={z.x}
                        y2={z.y + 30}
                        stroke="#14B8A6"
                        strokeOpacity="0.45"
                        strokeWidth="1"
                      />
                    </>
                  )}
                  <circle
                    cx={z.x}
                    cy={z.y}
                    r={active ? 11 : 8}
                    fill={active ? "#14B8A6" : "#1E293B"}
                    stroke={active ? "#CCFBF1" : "#64748B"}
                    strokeWidth="2"
                  />
                  <text
                    x={z.x}
                    y={z.y + 3.5}
                    textAnchor="middle"
                    fill={active ? "#042F2E" : "#CBD5E1"}
                    fontSize="9"
                    fontWeight="800"
                    fontFamily="monospace"
                  >
                    {idx + 1}
                  </text>
                </g>
              );
            })}
          </svg>

          <p className="text-xs text-slate-300 mt-2">
            <strong className="text-teal-300">{zone.label}:</strong> {zone.location}
          </p>
        </div>

        {/* Right: Magnified Field Label Readout */}
        <div className="md:col-span-5 bg-slate-900/90 rounded-xl border border-slate-700/80 p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded bg-teal-500/15 text-teal-300 border border-teal-500/35">
                {zone.badge}
              </span>
            </div>

            <div className="rounded-lg bg-[#070C17] border border-slate-700 overflow-hidden">
              <div className="bg-slate-800 px-3 py-1.5 border-b border-slate-700 text-[10px] font-mono font-bold text-slate-200 tracking-wide">
                {zone.stickerTitle}
              </div>
              <div className="p-3 space-y-2.5 font-mono">
                {zone.lines.map((line) => (
                  <div key={line.key} className="flex flex-col gap-0.5">
                    <span className="text-[9px] text-slate-400">{line.key}</span>
                    <span
                      className={`text-xs font-bold ${
                        line.accent
                          ? "text-teal-300 bg-teal-500/15 border border-teal-500/30 rounded px-1.5 py-0.5 inline-block w-fit"
                          : "text-slate-100"
                      }`}
                    >
                      {line.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed bg-slate-800/60 p-2.5 rounded-lg border border-slate-700/60">
            {zone.tip}
          </p>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * GUIDE 2: Tongue Weight & Trailer Sway Physics
 * ========================================================================== */
export function TongueSwayGuide() {
  const reducedMotion = usePrefersReducedMotion();
  const [tonguePct, setTonguePct] = useState<number>(12);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [phase, setPhase] = useState<number>(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (reducedMotion) setIsPlaying(false);
  }, [reducedMotion]);

  useEffect(() => {
    if (!isPlaying || reducedMotion) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      setPhase((p) => (p + dt * 4.2) % (Math.PI * 200));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, reducedMotion]);

  const isSwayRisk = tonguePct < 10;
  const isSquatRisk = tonguePct > 15;
  const status = isSwayRisk ? "sway" : isSquatRisk ? "squat" : "optimal";

  // Deterministic yaw angle (deg) around hitch ball when tongue weight < 10%
  const swayAmplitude = isSwayRisk ? (10 - tonguePct) * 3.8 + 4 : 0.4;
  const trailerAngle = reducedMotion
    ? isSwayRisk
      ? 11
      : 0
    : Math.sin(phase) * swayAmplitude;

  // Cargo block center X inside trailer box (trailer sits x=115..255, axle at x=182)
  // Lower tongue % = cargo shifted toward rear (left, x=135); higher % = shifted toward tongue (right, x=230)
  const cargoX = 128 + ((tonguePct - 6) / 12) * 96;
  const dashOffset = reducedMotion ? 0 : (phase * 28) % 44;

  return (
    <div className="space-y-4">
      {/* Presets + Play/Pause */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {[
            { label: "7% Sway Risk", value: 7 },
            { label: "12% Sweet Spot", value: 12 },
            { label: "17% Rear Squat", value: 17 },
          ].map((preset) => (
            <button
              key={preset.value}
              type="button"
              onClick={() => setTonguePct(preset.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${
                tonguePct === preset.value
                  ? "bg-teal-500/20 text-teal-300 border border-teal-400/60"
                  : "bg-slate-800/80 text-slate-300 border border-slate-700 hover:text-white"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setIsPlaying((p) => !p)}
          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-slate-200 border border-slate-700 hover:border-teal-500/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
        >
          {isPlaying ? "Pause road sim" : "Play road sim"}
        </button>
      </div>

      {/* Top-down Highway Simulation */}
      <div className="bg-[#070C17] rounded-xl border border-slate-800 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-[11px] uppercase tracking-wider font-bold text-slate-400">
            Top-Down 65 MPH Stability Model
          </span>
          <span
            className={`text-xs font-bold px-2.5 py-0.5 rounded-full border tabular-nums ${
              status === "sway"
                ? "bg-rose-500/15 text-rose-300 border-rose-500/40"
                : status === "squat"
                ? "bg-orange-500/15 text-orange-300 border-orange-500/40"
                : "bg-teal-500/15 text-teal-300 border-teal-500/40"
            }`}
          >
            {status === "sway"
              ? `⚠ ${tonguePct}% TW — High-Speed Sway Risk`
              : status === "squat"
              ? `⚠ ${tonguePct}% TW — Rear Squat & Light Steering`
              : `✓ ${tonguePct}% TW — Optimal Tracking`}
          </span>
        </div>

        <svg
          viewBox="0 0 500 165"
          className="w-full h-auto"
          role="img"
          aria-label={`Top-down highway trailer stability simulation at ${tonguePct}% tongue weight`}
        >
          {/* Highway Lane */}
          <rect x="0" y="18" width="500" height="128" rx="8" fill="#0F172A" />
          <line x1="0" y1="26" x2="500" y2="26" stroke="#334155" strokeWidth="2" />
          <line x1="0" y1="138" x2="500" y2="138" stroke="#334155" strokeWidth="2" />
          <line
            x1="0"
            y1="82"
            x2="500"
            y2="82"
            stroke="#1E293B"
            strokeWidth="2"
            strokeDasharray="24 20"
            strokeDashoffset={dashOffset}
          />

          {/* Tow Vehicle (right, moving right ->) */}
          <g transform={`translate(0, ${isSwayRisk ? -trailerAngle * 0.25 : 0})`}>
            <rect
              x="295"
              y="55"
              width="136"
              height="54"
              rx="11"
              fill="#1E293B"
              stroke={isSquatRisk ? "#FB923C" : "#2DD4BF"}
              strokeWidth="2"
            />
            {/* Windshield & cab */}
            <rect x="355" y="61" width="38" height="42" rx="5" fill="#0F172A" stroke="#475569" strokeWidth="1.5" />
            {/* Bed */}
            <rect x="303" y="62" width="44" height="40" rx="3" fill="#0B1120" stroke="#334155" strokeWidth="1.5" />
            {/* Front steer grip glow indicator */}
            {isSquatRisk && (
              <text x="412" y="45" textAnchor="middle" fill="#FB923C" fontSize="9" fontWeight="700">
                Light Front Steer
              </text>
            )}
            <text x="364" y="124" textAnchor="middle" fill="#94A3B8" fontSize="9" fontWeight="700">
              TOW VEHICLE (65 MPH →)
            </text>
          </g>

          {/* Hitch Ball Pivot at (285, 82) */}
          <circle cx="285" cy="82" r="5" fill="#2DD4BF" stroke="#0B1120" strokeWidth="2" />

          {/* Trailer pivoting around hitch ball (285, 82) */}
          <g transform={`rotate(${trailerAngle}, 285, 82)`}>
            {/* A-Frame Tongue */}
            <path
              d="M 285 82 L 248 64 M 285 82 L 248 100"
              stroke="#CBD5E1"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            {/* Trailer Body */}
            <rect
              x="108"
              y="56"
              width="142"
              height="52"
              rx="8"
              fill="#162033"
              stroke={isSwayRisk ? "#F43F5E" : isSquatRisk ? "#FB923C" : "#14B8A6"}
              strokeWidth="2.5"
            />
            {/* Axle line */}
            <line x1="178" y1="51" x2="178" y2="113" stroke="#64748B" strokeWidth="3" />
            <rect x="169" y="48" width="18" height="6" rx="2" fill="#475569" />
            <rect x="169" y="110" width="18" height="6" rx="2" fill="#475569" />
            <text x="178" y="42" textAnchor="middle" fill="#64748B" fontSize="8" fontWeight="700">
              AXLE
            </text>

            {/* Heavy Cargo Center-of-Gravity Block */}
            <rect
              x={cargoX - 18}
              y="68"
              width="36"
              height="28"
              rx="5"
              fill={isSwayRisk ? "#F43F5E" : isSquatRisk ? "#FB923C" : "#14B8A6"}
              fillOpacity="0.88"
            />
            <text
              x={cargoX}
              y="85"
              textAnchor="middle"
              fill="#070C17"
              fontSize="8.5"
              fontWeight="900"
            >
              LOAD
            </text>

            {/* Lateral whip arrows when sway risk */}
            {isSwayRisk && (
              <g>
                <path d="M 94 64 L 94 42 M 88 48 L 94 42 L 100 48" stroke="#FB7185" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                <path d="M 94 100 L 94 122 M 88 116 L 94 122 L 100 116" stroke="#FB7185" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              </g>
            )}
          </g>
        </svg>

        {/* Interactive Slider */}
        <div className="mt-3 pt-3 border-t border-slate-800">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <label htmlFor="guide-tw-slider" className="font-semibold text-slate-200">
              Shift Trailer Load (Tongue Weight %):
            </label>
            <span className="font-mono font-extrabold text-teal-300 tabular-nums">
              {tonguePct}% of Gross Trailer Weight
            </span>
          </div>
          <input
            id="guide-tw-slider"
            type="range"
            min={6}
            max={18}
            step={1}
            value={tonguePct}
            onChange={(e) => setTonguePct(Number(e.target.value))}
            className="w-full accent-teal-400 cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-slate-400 font-medium mt-1">
            <span className="text-rose-400">6–9%: Tail-Heavy (Whip / Sway)</span>
            <span className="text-teal-300 font-bold">10–15%: Sweet Spot (12%)</span>
            <span className="text-orange-300">16–18%: Nose-Heavy (Squat)</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * GUIDE 3: Hitch Drop Measurement & WDH FALR Leveling Guide
 * ========================================================================== */
const WDH_STEPS = [
  {
    step: "01",
    title: "Level Trailer → Measure Coupler (C)",
    detail:
      "Park on flat concrete, crank the tongue jack until the trailer frame reads level, then measure ground to the bottom inside of the coupler (typically ~17.5 in).",
    callout: "C = 17.5 in (Level Frame)",
  },
  {
    step: "02",
    title: "Measure Receiver Roof (H) − Squat",
    detail:
      "Measure ground to the top inside edge of your vehicle's receiver tube (e.g. 21.0 in), then subtract ~1.25 in for rear suspension squat under loaded tongue weight.",
    callout: "H (21.0\") − Squat (1.25\") = 19.75\" → 2\" Drop Mount",
  },
  {
    step: "03",
    title: "Tension WDH Trunnion Bars (FALR)",
    detail:
      "Over 5,000 lbs GTW (or 500 lbs TW), tensioning spring bars lifts the sagging rear hitch and restores 50%–100% of lost steering load back onto the front axle.",
    callout: "FALR 65%: +260 lbs restored to Front Steer Axle",
  },
];

export function HitchWdhGuide() {
  const reducedMotion = usePrefersReducedMotion();
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (reducedMotion) setIsPlaying(false);
  }, [reducedMotion]);

  useEffect(() => {
    if (!isPlaying || reducedMotion) return;
    const t = window.setInterval(() => {
      setStepIdx((s) => (s + 1) % WDH_STEPS.length);
    }, 4000);
    return () => window.clearInterval(t);
  }, [isPlaying, reducedMotion]);

  const current = WDH_STEPS[stepIdx];
  const wdhActive = stepIdx === 2;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Hitch measurement steps">
          {WDH_STEPS.map((st, i) => (
            <button
              key={st.step}
              type="button"
              role="tab"
              aria-selected={i === stepIdx}
              onClick={() => {
                setStepIdx(i);
                setIsPlaying(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${
                i === stepIdx
                  ? "bg-teal-500/20 text-teal-300 border border-teal-400/60"
                  : "bg-slate-800/80 text-slate-300 border border-slate-700 hover:text-white"
              }`}
            >
              <span className="font-mono text-teal-400 mr-1">{st.step}</span>
              {st.title.split("→")[0].trim()}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setIsPlaying((p) => !p)}
          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-slate-200 border border-slate-700 hover:border-teal-500/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
        >
          {isPlaying ? "Pause steps" : "Play steps"}
        </button>
      </div>

      <div className="bg-[#070C17] rounded-xl border border-slate-800 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-xs font-bold text-white">{current.title}</span>
          <span className="text-[11px] font-mono font-bold text-teal-300 bg-teal-500/15 border border-teal-500/35 px-2.5 py-0.5 rounded-md">
            {current.callout}
          </span>
        </div>

        <svg
          viewBox="0 0 520 170"
          className="w-full h-auto"
          role="img"
          aria-label={`Diagram showing ${current.title}`}
        >
          {/* Concrete Ground */}
          <line x1="16" y1="146" x2="504" y2="146" stroke="#334155" strokeWidth="2.5" />

          {/* Truck Rear + Front Profile (left side) */}
          <g transform={`translate(0, ${stepIdx === 1 ? 5 : 0})`}>
            <path
              d="M 38 118 L 46 84 L 94 78 L 116 52 L 184 52 L 198 82 L 222 82 L 222 118 Z"
              fill="#0F172A"
              stroke="#475569"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Front & Rear Tires */}
            <circle cx="84" cy="126" r="18" fill="#0B1120" stroke="#64748B" strokeWidth="3.5" />
            <circle cx="190" cy="126" r="18" fill="#0B1120" stroke="#64748B" strokeWidth="3.5" />
            {/* Receiver Tube */}
            <rect
              x="218"
              y="98"
              width="24"
              height="12"
              rx="2"
              fill="#1E293B"
              stroke={stepIdx === 1 ? "#2DD4BF" : "#64748B"}
              strokeWidth="2"
            />
          </g>

          {/* Drop Ball Mount + Ball */}
          <path
            d={`M 242 ${stepIdx === 1 ? 109 : 104} L 258 ${stepIdx === 1 ? 109 : 104} L 258 114 L 274 114`}
            fill="none"
            stroke="#2DD4BF"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="274" cy="110" r="5" fill="#F8FAFC" stroke="#14B8A6" strokeWidth="2" />

          {/* WDH Spring / Trunnion Bar (Step 3) */}
          {wdhActive && (
            <g>
              <path
                d="M 262 117 Q 295 130 330 116"
                fill="none"
                stroke="#2DD4BF"
                strokeWidth="4"
                strokeLinecap="round"
              />
              {/* Front Axle Downward Restoration Arrow */}
              <path
                d="M 84 22 L 84 46 M 77 39 L 84 46 L 91 39"
                stroke="#2DD4BF"
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
              />
              <text x="84" y="16" textAnchor="middle" fill="#2DD4BF" fontSize="9.5" fontWeight="800">
                +FALR STEER RESTORED
              </text>
              {/* Rear Lift Arrow */}
              <path
                d="M 230 88 L 230 66 M 224 73 L 230 66 L 236 73"
                stroke="#5EEAD4"
                strokeWidth="2.5"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* Trailer Frame & Aero Body (right side) */}
          <line x1="274" y1="114" x2="340" y2="114" stroke="#CBD5E1" strokeWidth="5" strokeLinecap="round" />
          <path
            d="M 332 114 L 348 52 Q 354 44 374 44 L 468 44 Q 478 44 478 56 L 478 114 Z"
            fill="#162033"
            stroke={stepIdx === 0 ? "#2DD4BF" : "#475569"}
            strokeWidth="2"
          />
          <rect x="374" y="60" width="44" height="24" rx="4" fill="#0B1120" stroke="#334155" strokeWidth="1.5" />
          <circle cx="408" cy="126" r="18" fill="#0B1120" stroke="#64748B" strokeWidth="3.5" />

          {/* Step 1 Dimension Tape: Coupler Height C */}
          {stepIdx === 0 && (
            <g>
              <line x1="294" y1="114" x2="294" y2="146" stroke="#2DD4BF" strokeWidth="2.5" />
              <line x1="288" y1="114" x2="300" y2="114" stroke="#2DD4BF" strokeWidth="2" />
              <line x1="288" y1="146" x2="300" y2="146" stroke="#2DD4BF" strokeWidth="2" />
              <rect x="252" y="122" width="38" height="16" rx="4" fill="#14B8A6" />
              <text x="271" y="133" textAnchor="middle" fill="#042F2E" fontSize="9.5" fontWeight="900">
                C: 17.5&quot;
              </text>
              {/* Level bubble badge */}
              <rect x="366" y="22" width="76" height="16" rx="8" fill="#0F172A" stroke="#2DD4BF" strokeWidth="1.5" />
              <circle cx="404" cy="30" r="3.5" fill="#2DD4BF" />
              <text x="404" y="16" textAnchor="middle" fill="#5EEAD4" fontSize="9" fontWeight="700">
                FRAME LEVEL 0.0°
              </text>
            </g>
          )}

          {/* Step 2 Dimension Tape: Receiver Roof H */}
          {stepIdx === 1 && (
            <g>
              <line x1="230" y1="103" x2="230" y2="146" stroke="#2DD4BF" strokeWidth="2.5" />
              <line x1="224" y1="103" x2="236" y2="103" stroke="#2DD4BF" strokeWidth="2" />
              <line x1="224" y1="146" x2="236" y2="146" stroke="#2DD4BF" strokeWidth="2" />
              <rect x="174" y="64" width="114" height="18" rx="4" fill="#14B8A6" />
              <text x="231" y="76" textAnchor="middle" fill="#042F2E" fontSize="9.5" fontWeight="900">
                H: 21&quot; − 1.25&quot; SQUAT
              </text>
            </g>
          )}
        </svg>

        <p className="text-xs text-slate-300 leading-relaxed mt-3 pt-3 border-t border-slate-800">
          {current.detail}
        </p>
      </div>
    </div>
  );
}

/* ============================================================================
 * GUIDE 4: The 80% Safety Rule & Payload Trap
 * ========================================================================== */
export function PayloadTrapGuide() {
  const [trailerLbs, setTrailerLbs] = useState<number>(9000);
  const [cabCargoLbs, setCabCargoLbs] = useState<number>(850);

  const maxTowLbs = 10000;
  const safe80Lbs = 8000;
  const maxPayloadLbs = 1650;
  const wdhHardwareLbs = 100;
  const tongueLbs = Math.round(trailerLbs * 0.12);

  const totalPayloadUsed = cabCargoLbs + wdhHardwareLbs + tongueLbs;
  const payloadPct = Math.round((totalPayloadUsed / maxPayloadLbs) * 100);
  const towPct = Math.round((trailerLbs / maxTowLbs) * 100);
  const payloadOver = totalPayloadUsed - maxPayloadLbs;

  return (
    <div className="space-y-4">
      {/* Quick Scenario Buttons */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setTrailerLbs(9000);
            setCabCargoLbs(850);
          }}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${
            trailerLbs === 9000 && cabCargoLbs === 850
              ? "bg-rose-500/20 text-rose-300 border border-rose-500/50"
              : "bg-slate-800 text-slate-300 border border-slate-700 hover:text-white"
          }`}
        >
          ⚠ Brochure Trap (9,000 lb Trailer)
        </button>
        <button
          type="button"
          onClick={() => {
            setTrailerLbs(6500);
            setCabCargoLbs(650);
          }}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${
            trailerLbs === 6500 && cabCargoLbs === 650
              ? "bg-teal-500/20 text-teal-300 border border-teal-400/60"
              : "bg-slate-800 text-slate-300 border border-slate-700 hover:text-white"
          }`}
        >
          ✓ Safe 80% Setup (6,500 lb Trailer)
        </button>
      </div>

      {/* Dual Synchronized Telemetry Bars */}
      <div className="bg-[#070C17] rounded-xl border border-slate-800 p-4 space-y-4">
        {/* Bar 1: Brochure Towing Capacity */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-bold text-slate-200">
              1. Brochure Max Tow Rating ({maxTowLbs.toLocaleString()} lbs)
            </span>
            <span
              className={`font-mono font-bold tabular-nums ${
                trailerLbs <= safe80Lbs ? "text-teal-300" : "text-orange-300"
              }`}
            >
              {trailerLbs.toLocaleString()} lbs ({towPct}%)
            </span>
          </div>
          <div className="relative h-5 w-full rounded-full bg-slate-900 border border-slate-700 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                trailerLbs <= safe80Lbs ? "bg-teal-500" : "bg-orange-500"
              }`}
              style={{ width: `${Math.min(100, towPct)}%` }}
            />
            {/* 80% Safe Ceiling Marker */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-white"
              style={{ left: "80%" }}
              title="80% Safe Continuous Limit (8,000 lbs)"
            />
          </div>
          <div className="flex justify-between text-[10px] text-slate-400 mt-1">
            <span>0 lbs</span>
            <span className="text-teal-300 font-semibold">▲ 80% Safe Ceiling (8,000 lbs)</span>
            <span>10,000 lbs</span>
          </div>
        </div>

        {/* Bar 2: Door-Jamb Payload (The Hidden Bottleneck) */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-bold text-white">
              2. Door-Jamb Payload Limit ({maxPayloadLbs.toLocaleString()} lbs)
            </span>
            <span
              className={`font-mono font-extrabold tabular-nums ${
                payloadOver > 0 ? "text-rose-400" : "text-teal-300"
              }`}
            >
              {totalPayloadUsed.toLocaleString()} / {maxPayloadLbs.toLocaleString()} lbs ({payloadPct}%)
            </span>
          </div>
          <div className="h-6 w-full rounded-full bg-slate-900 border border-slate-700 overflow-hidden flex">
            <div
              className="h-full bg-sky-500 transition-all duration-300 flex items-center justify-center text-[9px] font-bold text-slate-950 truncate px-1"
              style={{ width: `${Math.min(100, (cabCargoLbs / maxPayloadLbs) * 100)}%` }}
              title={`Family & Gear: ${cabCargoLbs} lbs`}
            >
              Cab {cabCargoLbs}
            </div>
            <div
              className="h-full bg-slate-400 transition-all duration-300"
              style={{ width: `${Math.min(20, (wdhHardwareLbs / maxPayloadLbs) * 100)}%` }}
              title={`Hitch Hardware: ${wdhHardwareLbs} lbs`}
            />
            <div
              className={`h-full transition-all duration-300 flex items-center justify-center text-[9px] font-extrabold truncate px-1 ${
                payloadOver > 0 ? "bg-rose-500 text-white" : "bg-teal-400 text-slate-950"
              }`}
              style={{ width: `${Math.min(100, (tongueLbs / maxPayloadLbs) * 100)}%` }}
              title={`12% Tongue Weight: ${tongueLbs} lbs`}
            >
              Tongue {tongueLbs}
            </div>
          </div>
          <div className="mt-2 p-2.5 rounded-lg text-xs font-medium border flex items-center justify-between gap-2 bg-slate-900/80 border-slate-700/80">
            {payloadOver > 0 ? (
              <span className="text-rose-300">
                <strong>Payload Trap Triggered:</strong> Even though the trailer is below 10,000 lbs, you exceed door-jamb payload by{" "}
                <strong className="text-rose-200 underline">+{payloadOver.toLocaleString()} lbs</strong>.
              </span>
            ) : (
              <span className="text-teal-300">
                <strong>Cleared Safe Margin:</strong>{" "}
                <strong className="text-white">{Math.abs(payloadOver).toLocaleString()} lbs</strong> of payload headroom remaining and inside the 80% continuous cooling/braking buffer.
              </span>
            )}
          </div>
        </div>

        {/* Sliders */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800">
          <div>
            <div className="flex justify-between text-[11px] text-slate-300 mb-1">
              <label htmlFor="guide-trailer-wt">Loaded Trailer Weight</label>
              <span className="font-mono font-bold text-white tabular-nums">
                {trailerLbs.toLocaleString()} lbs
              </span>
            </div>
            <input
              id="guide-trailer-wt"
              type="range"
              min={4000}
              max={10000}
              step={250}
              value={trailerLbs}
              onChange={(e) => setTrailerLbs(Number(e.target.value))}
              className="w-full accent-teal-400 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-[11px] text-slate-300 mb-1">
              <label htmlFor="guide-cab-wt">Family + Bed Cargo</label>
              <span className="font-mono font-bold text-white tabular-nums">
                {cabCargoLbs.toLocaleString()} lbs
              </span>
            </div>
            <input
              id="guide-cab-wt"
              type="range"
              min={200}
              max={1100}
              step={50}
              value={cabCargoLbs}
              onChange={(e) => setCabCargoLbs(Number(e.target.value))}
              className="w-full accent-teal-400 cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function MicroGuideRenderer({ guideId }: { guideId: MicroGuideId }) {
  switch (guideId) {
    case "sticker-scan":
      return <StickerScanGuide />;
    case "tongue-sway":
      return <TongueSwayGuide />;
    case "hitch-wdh":
      return <HitchWdhGuide />;
    case "payload-trap":
      return <PayloadTrapGuide />;
  }
}
