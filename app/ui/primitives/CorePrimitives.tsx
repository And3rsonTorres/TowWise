"use client";

import React from "react";

const PANEL_VARIANTS = {
  panel: "bg-surface/85 p-5 rounded-xl border border-edge shadow-sm",
  stage: "telemetry-stage rounded-xl border border-slate-800 p-4",
  frosted: "bg-surface/85 backdrop-blur-md border border-edge rounded-xl px-4 py-3 shadow-sm",
  subtle: "bg-surface-deep/80 p-3.5 rounded-xl border border-edge",
} as const;

export function SurfacePanel({
  variant = "panel",
  className = "",
  children,
}: {
  variant?: keyof typeof PANEL_VARIANTS;
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={`${PANEL_VARIANTS[variant]} ${className}`}>{children}</div>;
}

export interface PillOption<T extends string | number> {
  value: T;
  label: string;
  prefix?: string;
  activeClass?: string;
}

export function PillTabStrip<T extends string | number>({
  options,
  activeValue,
  onSelect,
  ariaLabel,
  asTabs = false,
  playToggle,
}: {
  options: PillOption<T>[];
  activeValue: T;
  onSelect: (val: T) => void;
  ariaLabel?: string;
  asTabs?: boolean;
  playToggle?: { isPlaying: boolean; onToggle: () => void; pauseLabel: string; playLabel: string };
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap gap-1.5" role={asTabs ? "tablist" : undefined} aria-label={ariaLabel}>
        {options.map((opt) => {
          const active = opt.value === activeValue;
          return (
            <button
              key={String(opt.value)}
              type="button"
              role={asTabs ? "tab" : undefined}
              aria-selected={asTabs ? active : undefined}
              onClick={() => onSelect(opt.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
                active
                  ? opt.activeClass ?? "bg-teal-500/15 text-accent border border-teal-500/50"
                  : "bg-surface-raised/80 text-ink-muted border border-edge-strong hover:text-ink"
              }`}
            >
              {opt.prefix && <span className="font-mono mr-1.5 text-accent">{opt.prefix}</span>}
              {opt.label}
            </button>
          );
        })}
      </div>
      {playToggle && (
        <button
          type="button"
          onClick={playToggle.onToggle}
          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-surface-raised text-ink-muted border border-edge-strong hover:border-teal-500/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
        >
          {playToggle.isPlaying ? playToggle.pauseLabel : playToggle.playLabel}
        </button>
      )}
    </div>
  );
}

export function RangeField({
  id,
  label,
  valueLabel,
  value,
  min,
  max,
  step,
  onChange,
  footer,
}: {
  id: string;
  label: string;
  valueLabel: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (n: number) => void;
  footer?: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <label htmlFor={id} className="font-semibold text-ink-muted">{label}</label>
        <span className="font-mono font-extrabold text-accent tabular-nums">{valueLabel}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-teal-500 cursor-pointer"
      />
      {footer}
    </div>
  );
}

/** Shared zero-dependency fallback UI used by app/error.tsx and app/global-error.tsx. */
export function ErrorFallback({ title = "Something went wrong", detail, onReset }: { title?: string; detail?: string; onReset: () => void }) {
  return (
    <div role="alert" className="mx-auto my-16 max-w-lg rounded-2xl border border-edge bg-surface/95 p-8 text-center text-ink shadow-2xl">
      <p className="text-xs font-semibold uppercase tracking-widest text-accent">TowWise Recovery</p>
      <h1 className="mt-2 text-2xl font-bold text-ink">{title}</h1>
      <p className="mt-2 text-sm text-ink-muted">
        {detail || "An unexpected error interrupted this view. Your offline towing data is safe."}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={onReset}
          className="rounded-lg bg-teal-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-teal-400"
        >
          Try again
        </button>
        <button
          type="button"
          onClick={() => window.location.assign("/")}
          className="rounded-lg border border-edge-strong bg-surface-raised px-4 py-2 text-sm font-semibold text-ink transition hover:opacity-90"
        >
          Back to calculator
        </button>
      </div>
    </div>
  );
}
