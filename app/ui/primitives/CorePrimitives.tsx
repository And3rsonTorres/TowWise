"use client";

import React from "react";
import Link from "next/link";

const PANEL_VARIANTS = {
  panel: "bg-surface p-5 rounded-2xl border border-edge shadow-sm",
  stage: "telemetry-stage rounded-2xl border border-slate-700 p-4",
  frosted: "bg-surface border border-edge rounded-2xl px-4 py-3 shadow-sm",
  subtle: "bg-surface-deep p-3.5 rounded-xl border border-edge",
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
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
                active
                  ? opt.activeClass ?? "bg-teal-50 dark:bg-teal-950/70 text-accent border border-accent"
                  : "bg-surface-raised text-ink-muted border border-edge-strong hover:text-ink"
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
          className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-surface-raised text-ink border border-edge-strong hover:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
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
        className="w-full accent-teal-700 dark:accent-teal-400 cursor-pointer"
      />
      {footer}
    </div>
  );
}

import { useLocale } from "@/app/lib/i18n";

/** Shared zero-dependency fallback UI used by app/error.tsx and app/global-error.tsx. */
export function ErrorFallback({ title, detail, onReset }: { title?: string; detail?: string; onReset: () => void }) {
  const { t } = useLocale();
  return (
    <div role="alert" className="mx-auto my-16 max-w-lg rounded-2xl border border-edge bg-surface p-8 text-center text-ink shadow-md">
      <p className="text-xs font-semibold uppercase tracking-widest text-accent">{t("err.kicker")}</p>
      <h1 className="mt-2 text-2xl font-bold text-ink">{title || t("err.title")}</h1>
      <p className="mt-2 text-sm text-ink-muted">{detail || t("err.detail")}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={onReset}
          className="rounded-full bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          {t("err.retry")}
        </button>
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-xl border border-edge-strong bg-surface-raised px-5 py-2.5 text-sm font-semibold text-ink transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          {t("err.home")}
        </Link>
      </div>
    </div>
  );
}
