"use client";

import React from "react";
import { Chip, Input, Progress, Slider } from "@heroui/react";

export type SemanticTone = "success" | "warning" | "danger" | "primary" | "secondary";
export type ChipTone = SemanticTone | "default";

const STATUS_TONE_MAP: Record<string, SemanticTone> = {
  safe: "success",
  optimal: "success",
  level: "success",
  full: "primary",
  caution: "warning",
  under_tensioned: "warning",
  drop: "warning",
  nose_high: "warning",
  rise: "secondary",
  danger: "danger",
  overloaded: "danger",
  sway_risk: "danger",
  nose_low: "danger",
};

export const statusToChipColor = (status: string): SemanticTone => STATUS_TONE_MAP[status] ?? "danger";

export const DARK_MODAL_CLASSES = {
  base: "bg-surface border border-edge-strong text-ink",
  header: "border-b border-edge",
  footer: "border-t border-edge",
} as const;

export const DARK_INPUT_CLASSES = {
  label: "text-ink-muted font-semibold text-xs",
  input: "bg-transparent text-ink font-semibold text-base placeholder:text-ink-subtle",
  inputWrapper:
    "bg-surface-deep border-edge-strong data-[hover=true]:border-primary group-data-[focus=true]:border-primary rounded-2xl min-h-[48px] px-3.5",
  description: "text-xs text-ink-subtle",
} as const;

export const DARK_SELECT_CLASSES = {
  label: "text-ink-muted font-semibold text-xs pb-1",
  value: "text-ink font-semibold truncate",
  innerWrapper: "min-w-0",
  trigger:
    "bg-surface-deep border-edge-strong data-[hover=true]:border-primary data-[focus=true]:border-primary text-ink rounded-2xl min-h-[48px] px-3.5",
  popoverContent: "bg-surface border border-edge-strong text-ink shadow-lg rounded-2xl",
} as const;

import { SurfacePanel } from "./CorePrimitives";
export { SurfacePanel };

const TILE_TONES = {
  default: "bg-surface-raised border-edge-strong",
  dark: "bg-surface border-edge",
  deep: "bg-surface-deep border-edge",
  emerald: "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 dark:border-emerald-700",
  teal: "bg-teal-50 dark:bg-teal-950/60 border-teal-400 dark:border-teal-700",
} as const;

export function MetricTile({
  label,
  value,
  unit,
  sub,
  badge,
  tone = "default",
  valueClass = "text-ink",
  labelClass = "text-ink-subtle",
  align = "left",
  size = "md",
}: {
  label: string;
  value: React.ReactNode;
  unit?: string;
  sub?: React.ReactNode;
  badge?: { text: string; color: ChipTone };
  tone?: keyof typeof TILE_TONES;
  valueClass?: string;
  labelClass?: string;
  align?: "left" | "center";
  size?: "sm" | "md";
}) {
  return (
    <div
      className={`${TILE_TONES[tone]} ${size === "sm" ? "p-2.5 rounded-xl" : "p-3.5 rounded-xl"} border ${
        align === "center" ? "text-center" : ""
      }`}
    >
      <span className={`text-xs uppercase tracking-wider font-bold block ${labelClass}`}>
        {label}
      </span>
      <p className={`${size === "sm" ? "text-base sm:text-lg font-black" : "text-xl font-extrabold"} mt-0.5 ${valueClass}`}>
        {value}
        {unit && <span className="text-xs font-normal text-ink-muted ml-1">{unit}</span>}
      </p>
      {badge && (
        <Chip color={badge.color} variant="flat" size="sm" className="mt-1 text-xs h-5 font-semibold">
          {badge.text}
        </Chip>
      )}
      {sub && <span className="text-xs text-ink-muted block mt-1 font-medium">{sub}</span>}
    </div>
  );
}

export function NumberFieldCard({
  label,
  value,
  min = 0,
  max,
  onChange,
  helper,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (n: number) => void;
  helper: string;
}) {
  return (
    <div className="bg-surface-deep p-3 rounded-xl border border-edge">
      <label className="text-xs font-semibold text-ink-muted block mb-1">{label}</label>
      <Input
        type="number"
        min={min}
        max={max}
        size="sm"
        value={value.toString()}
        onChange={(e) => onChange(Math.max(min, parseInt(e.target.value, 10) || min))}
        classNames={{ input: "bg-transparent text-ink font-bold", inputWrapper: "bg-surface border-edge-strong rounded-2xl" }}
      />
      <span className="text-xs text-ink-subtle mt-1 block">{helper}</span>
    </div>
  );
}

export function HeightSliderTile({
  label,
  value,
  defaultValue,
  defaultTag,
  min,
  max,
  step = 0.5,
  color,
  badgeClass,
  resetClass,
  helper,
  onChange,
}: {
  label: string;
  value: number;
  defaultValue: number;
  defaultTag: string;
  min: number;
  max: number;
  step?: number;
  color: "primary" | "success";
  badgeClass: string;
  resetClass: string;
  helper: string;
  onChange: (n: number) => void;
}) {
  return (
    <SurfacePanel variant="subtle" className="flex flex-col justify-between">
      <div className="flex justify-between items-center mb-1">
        <label className="text-xs font-semibold text-ink-muted">{label}</label>
        <span className={`text-xs font-bold px-2 py-0.5 rounded border ${badgeClass}`}>
          {value.toFixed(1)}&quot;
        </span>
      </div>
      <Slider
        size="sm"
        step={step}
        minValue={min}
        maxValue={max}
        value={value}
        onChange={(v) => onChange(typeof v === "number" ? v : v[0])}
        color={color}
        className="max-w-full my-1.5"
      />
      <div className="flex justify-between items-center text-[10px] text-ink-subtle mt-1">
        <span>{helper}</span>
        {value !== defaultValue && (
          <button
            type="button"
            onClick={() => onChange(defaultValue)}
            className={`${resetClass} font-semibold underline`}
          >
            {defaultTag}
          </button>
        )}
      </div>
    </SurfacePanel>
  );
}

export function GaugeProgressCard({
  title,
  statusText,
  statusColor,
  advice,
  extraAction,
  inputLabel,
  inputDescription,
  inputValue,
  inputMin = 0,
  onInputChange,
  progressPercent,
  barLabels,
  footerLeft,
  footerRight,
}: {
  title: React.ReactNode;
  statusText: string;
  statusColor: ChipTone;
  advice: string;
  extraAction?: React.ReactNode;
  inputLabel: string;
  inputDescription?: string;
  inputValue: number;
  inputMin?: number;
  onInputChange: (n: number) => void;
  progressPercent: number;
  barLabels: [React.ReactNode, React.ReactNode, React.ReactNode];
  footerLeft: React.ReactNode;
  footerRight: React.ReactNode;
}) {
  return (
    <SurfacePanel>
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 mb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-base font-bold text-ink flex flex-wrap items-center gap-2">
              <span>{title}</span>
              <Chip color={statusColor} variant="flat" size="sm" className="font-semibold max-w-full">
                {statusText}
              </Chip>
            </h4>
            {extraAction}
          </div>
          <p className="text-xs text-ink-muted mt-1 leading-relaxed">{advice}</p>
        </div>
        <div className="w-full sm:w-48 shrink-0 space-y-1">
          <label className="block text-xs font-semibold text-ink-muted">{inputLabel}</label>
          <Input
            type="number"
            aria-label={inputLabel}
            description={inputDescription}
            value={inputValue.toString()}
            onChange={(e) => onInputChange(Math.max(inputMin, parseInt(e.target.value, 10) || inputMin))}
            variant="bordered"
            size="sm"
            classNames={DARK_INPUT_CLASSES}
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-ink-muted font-medium">
          {barLabels.map((lbl, i) => (
            <React.Fragment key={i}>{lbl}</React.Fragment>
          ))}
        </div>
        <Progress value={Math.min(progressPercent, 150)} maxValue={100} color={statusColor} className="h-3 rounded-full" />
        <div className="flex justify-between text-xs text-ink-subtle pt-1">
          <span>{footerLeft}</span>
          <span>{footerRight}</span>
        </div>
      </div>
    </SurfacePanel>
  );
}
