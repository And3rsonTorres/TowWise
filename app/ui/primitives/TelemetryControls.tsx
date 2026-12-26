"use client";

import React from "react";

/**
 * Guaranteed WCAG AA/AAA primary CTA styling across Light & Dark themes
 * (dark teal + white text in Light Mode; bright teal + deep slate text in Dark Mode).
 */
export const PRIMARY_CTA_CLASS =
  "bg-teal-700 hover:bg-teal-800 text-white dark:bg-teal-500 dark:hover:bg-teal-400 dark:text-slate-950 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

export const CAUTION_CTA_CLASS =
  "bg-orange-700 hover:bg-orange-800 text-white dark:bg-orange-500 dark:hover:bg-orange-400 dark:text-slate-950 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

const MAKE_MONOGRAMS: Record<string, string> = {
  acura: "AC",
  audi: "AU",
  bmw: "BM",
  buick: "BK",
  cadillac: "CD",
  chevrolet: "CH",
  chrysler: "CR",
  dodge: "DG",
  ford: "FD",
  gmc: "GM",
  honda: "HN",
  hyundai: "HY",
  infiniti: "IN",
  isuzu: "IZ",
  jaguar: "JG",
  jeep: "JP",
  kia: "KA",
  "land rover": "LR",
  lexus: "LX",
  lincoln: "LN",
  mazda: "MZ",
  "mercedes-benz": "MB",
  mercury: "MC",
  mini: "MN",
  mitsubishi: "MT",
  nissan: "NS",
  oldsmobile: "OL",
  plymouth: "PL",
  pontiac: "PT",
  porsche: "PR",
  ram: "RM",
  rivian: "RV",
  saab: "SA",
  saturn: "ST",
  scion: "SC",
  subaru: "SB",
  suzuki: "SZ",
  tesla: "TS",
  toyota: "TY",
  volkswagen: "VW",
  volvo: "VL",
};

export function getMakeMonogram(make: string): string {
  const key = make.trim().toLowerCase();
  if (MAKE_MONOGRAMS[key]) return MAKE_MONOGRAMS[key];
  const parts = make.trim().split(/[\s-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return make.trim().slice(0, 2).toUpperCase() || "TW";
}

export function BrandMonogram({
  make,
  size = "md",
}: {
  make: string;
  size?: "sm" | "md";
}) {
  const code = getMakeMonogram(make);
  const dim = size === "sm" ? "w-8 h-8 rounded-lg text-xs" : "w-10 h-10 rounded-xl text-sm";
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center shrink-0 font-mono font-black tracking-tight text-accent bg-teal-500/10 dark:bg-teal-400/10 border border-teal-600/30 dark:border-teal-400/35 ${dim}`}
    >
      {code}
    </span>
  );
}

export interface TelemetryHeaderKpi {
  label: string;
  value: string;
  unit?: string;
  tone?: "accent" | "safe" | "ink";
}

interface TelemetryPageHeaderProps {
  eyebrow: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  provenance?: string;
  kpis?: TelemetryHeaderKpi[];
  actions?: React.ReactNode;
}

/**
 * Centered Framed Telemetry Hero Banner shared across /vehicles/**, /tow-capacity/**,
 * and /compare/**. Mirrors TowWise's centered editorial rhythm on / and /guides with
 * subtle engineering gridlines and a top Telemetry Teal hairline accent.
 */
export function TelemetryPageHeader({
  eyebrow,
  title,
  subtitle,
  provenance,
  kpis,
  actions,
}: TelemetryPageHeaderProps) {
  return (
    <header className="tw-hero-banner rounded-2xl p-5 sm:p-7 shadow-sm text-center flex flex-col items-center gap-4">
      <div className="flex flex-col items-center gap-2.5 max-w-3xl mx-auto">
        <span className="inline-flex items-center justify-center px-3.5 py-1 rounded-full bg-teal-500/10 dark:bg-teal-400/10 border border-teal-600/35 dark:border-teal-400/35 text-xs font-mono font-bold uppercase tracking-wider text-accent">
          {eyebrow}
        </span>
        <h1 className="text-2xl sm:text-4xl font-black text-ink tracking-tight leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm sm:text-base text-ink-muted leading-relaxed max-w-2xl">
            {subtitle}
          </p>
        )}
        {provenance && (
          <p className="text-xs font-mono text-ink-subtle">
            {provenance}
          </p>
        )}
      </div>

      {kpis && kpis.length > 0 && (
        <div
          className={`w-full max-w-3xl grid gap-2.5 sm:gap-3 pt-1 ${
            kpis.length === 2
              ? "grid-cols-2 max-w-md"
              : kpis.length === 3
                ? "grid-cols-1 sm:grid-cols-3 max-w-2xl"
                : "grid-cols-2 sm:grid-cols-4"
          }`}
        >
          {kpis.map((k) => {
            const valueTone =
              k.tone === "accent"
                ? "text-accent"
                : k.tone === "safe"
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-ink";
            return (
              <div
                key={k.label}
                className="rounded-xl bg-surface-deep border border-edge px-3.5 py-2.5 text-center"
              >
                <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-ink-subtle leading-tight">
                  {k.label}
                </p>
                <p className={`text-lg sm:text-2xl font-mono font-black tabular-nums mt-0.5 ${valueTone}`}>
                  {k.value}
                  {k.unit && (
                    <span className="text-xs font-sans font-semibold text-ink-muted ml-1">
                      {k.unit}
                    </span>
                  )}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {actions && (
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          {actions}
        </div>
      )}
    </header>
  );
}

/**
 * Proportional horizontal capacity bar. Supports optional dual-tone mode showing
 * the 80% continuous safe ceiling (solid teal) inside the 100% factory rating envelope.
 */
export function CapacityMeter({
  value,
  max,
  dualTone80 = false,
  heightClass = "h-1.5",
}: {
  value: number;
  max: number;
  dualTone80?: boolean;
  heightClass?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.max(8, Math.round((value / max) * 100))) : 0;
  return (
    <div
      aria-hidden="true"
      className={`w-full rounded-full bg-surface-raised border border-edge/60 overflow-hidden ${heightClass}`}
    >
      {dualTone80 ? (
        <div
          className="h-full rounded-full bg-teal-500/20 dark:bg-teal-400/20 border-r border-teal-500/50 overflow-hidden transition-all"
          style={{ width: `${pct}%` }}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-teal-700 to-teal-500 dark:from-teal-500 dark:to-teal-300"
            style={{ width: "80%" }}
          />
        </div>
      ) : (
        <div
          className="h-full rounded-full bg-gradient-to-r from-teal-700 to-teal-500 dark:from-teal-500 dark:to-teal-300 transition-all"
          style={{ width: `${pct}%` }}
        />
      )}
    </div>
  );
}

/**
 * Unit-adorned numeric weight input (`LBS` suffix) with tabular monospace digits.
 */
export function WeightInput({
  id,
  name,
  value,
  onChange,
  min = 500,
  max = 38000,
  step = 100,
  ariaLabel,
  className = "",
}: {
  id?: string;
  name?: string;
  value: string | number;
  onChange: (val: string) => void;
  min?: number;
  max?: number;
  step?: number;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <div className={`relative flex items-center ${className}`}>
      <input
        id={id}
        name={name}
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl bg-surface-deep border border-edge-strong pl-3.5 pr-12 py-2.5 text-base font-mono font-black tabular-nums text-ink focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition-colors"
      />
      <span
        aria-hidden="true"
        className="absolute right-3.5 text-xs font-mono font-bold tracking-wider text-ink-subtle pointer-events-none select-none"
      >
        LBS
      </span>
    </div>
  );
}

/**
 * Lightweight styled native <select> backed by progressive `appearance: base-select`
 * (`modern-web-guidance: branded-select-styling`) and clean cross-browser SVG chevron fallback.
 */
export function TelemetrySelect({
  id,
  name,
  value,
  onChange,
  disabled,
  ariaLabel,
  className = "",
  children,
}: {
  id?: string;
  name?: string;
  value: string | number;
  onChange: (val: string) => void;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <select
      id={id}
      name={name}
      value={value}
      disabled={disabled}
      aria-label={ariaLabel}
      onChange={(e) => onChange(e.target.value)}
      className={`tw-select w-full rounded-xl bg-surface-deep border border-edge-strong px-3 py-2 text-sm font-medium text-ink disabled:opacity-50 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition-colors cursor-pointer ${className}`}
    >
      {children}
    </select>
  );
}
