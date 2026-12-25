/**
 * Compact Inline Loading Pill: low-profile horizontal pill pairing TowWise's
 * mini animated logo gauge with a native indeterminate gliding <progress> bar.
 * Accessible label is announced politely via role="status" and linked to the
 * native <progress> via aria-labelledby without cluttering the visual pill.
 */
import React, { useId } from "react";

export interface LoadingProps {
  /** Screen-reader status message associated with the progress bar */
  label?: string;
  /** Compact density for inline dropdowns/cards ("sm") or standard ("md") */
  size?: "sm" | "md";
  /** Optional extra classes on the outer pill */
  className?: string;
}

export const Loading: React.FC<LoadingProps> = ({
  label = "Loading…",
  size = "md",
  className = "",
}) => {
  const uid = useId().replace(/:/g, "");
  const labelId = `tw-load-lbl-${uid}`;
  const bgId = `tw-gauge-bg-${uid}`;
  const arcId = `tw-gauge-arc-${uid}`;

  const isSm = size === "sm";
  const gaugeSize = isSm ? 20 : 24;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`inline-flex items-center rounded-full bg-surface/95 border border-edge-strong/60 shadow-sm backdrop-blur-sm select-none ${
        isSm ? "gap-2 pl-1 pr-2.5 py-1" : "gap-2.5 pl-1.5 pr-3.5 py-1.5"
      } ${className}`.trim()}
    >
      <svg
        aria-hidden="true"
        focusable="false"
        width={gaugeSize}
        height={gaugeSize}
        viewBox="0 0 28 28"
        fill="none"
        className="shrink-0"
      >
        <defs>
          <linearGradient id={bgId} x1="0" y1="0" x2="28" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#111C33" />
            <stop offset="100%" stopColor="#070C17" />
          </linearGradient>
          <linearGradient id={arcId} x1="6" y1="20" x2="23" y2="10" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0D9488" />
            <stop offset="55%" stopColor="#14B8A6" />
            <stop offset="100%" stopColor="#2DD4BF" />
          </linearGradient>
        </defs>

        {/* Deep Slate Circular Instrument Bezel */}
        <circle cx="14" cy="14" r="13" fill={`url(#${bgId})`} stroke="#1E293B" strokeWidth="1.25" />

        {/* 260-deg Outer Gauge Track */}
        <path
          d="M 6.95 19.91 A 9.2 9.2 0 1 1 21.05 19.91"
          stroke="#334155"
          strokeWidth="2.3"
          strokeLinecap="round"
        />

        {/* Telemetry Teal 80% Safe Arc */}
        <path
          className="tw-gauge-arc"
          d="M 6.95 19.91 A 9.2 9.2 0 1 1 23.0 12.09"
          stroke={`url(#${arcId})`}
          strokeWidth="2.3"
          strokeLinecap="round"
        />

        {/* 80% Threshold Marker Tick */}
        <line
          x1="21.2"
          y1="12.4"
          x2="23.6"
          y2="11.9"
          stroke="#5EEAD4"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Mini Level Horizon Dash */}
        <line
          x1="10.4"
          y1="21.4"
          x2="17.6"
          y2="21.4"
          stroke="#14B8A6"
          strokeOpacity="0.65"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Animated Precision Indicator Needle */}
        <g className="tw-gauge-needle">
          <line
            x1="14"
            y1="14"
            x2="14"
            y2="6.3"
            stroke="#5EEAD4"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </g>

        {/* Central Hitch Pivot Dot */}
        <circle cx="14" cy="14" r="2.2" fill="#0B1120" stroke="#2DD4BF" strokeWidth="1.25" />
      </svg>

      <progress
        aria-labelledby={labelId}
        className={`tw-loading-progress shrink-0 ${isSm ? "w-24 h-[5px]" : "w-32 sm:w-36 h-1.5"}`}
      />

      <span id={labelId} className="sr-only">
        {label}
      </span>
    </div>
  );
};

export default Loading;
