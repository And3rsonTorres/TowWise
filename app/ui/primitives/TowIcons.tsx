"use client";

import React from "react";

/**
 * Bespoke zero-dependency TowWise vector iconography.
 *
 * Designed in a borderless Ghost Duotone style (1.65px rounded strokes with a subtle
 * translucent interior tint directly inside the SVG path) so static heading and status
 * icons stay refined and never look like clickable button boxes.
 */
export type TowIconName =
  | "sliders"
  | "bolt"
  | "vin"
  | "search"
  | "clipboard"
  | "car"
  | "truck"
  | "suv"
  | "sedan"
  | "boat"
  | "camper"
  | "trailer"
  | "heavyTruck"
  | "camera"
  | "scale"
  | "target"
  | "hitch"
  | "hitchBall"
  | "ruler"
  | "cargo"
  | "link"
  | "document"
  | "printer"
  | "shield"
  | "checkCircle"
  | "alert"
  | "xCircle"
  | "bulb"
  | "chat"
  | "pin"
  | "star"
  | "signalOff"
  | "video"
  | "download"
  | "clock"
  | "book"
  | "arrowUp";

interface IconGeometry {
  fillLayer?: React.ReactNode;
  strokes: React.ReactNode;
}

const ICON_GEOMETRY: Record<TowIconName, IconGeometry> = {
  sliders: {
    fillLayer: (
      <>
        <circle cx="9" cy="7" r="2.6" />
        <circle cx="15" cy="17" r="2.6" />
      </>
    ),
    strokes: (
      <>
        <path d="M4 7h2.5M11.5 7H20M4 17h8.5M17.5 17H20" />
        <circle cx="9" cy="7" r="2.4" />
        <circle cx="15" cy="17" r="2.4" />
      </>
    ),
  },
  bolt: {
    fillLayer: <path d="M13 2.5 4.8 13H11l-.9 8.5L18.5 11H12l1-8.5z" />,
    strokes: <path d="M13 2.5 4.8 13H11l-.9 8.5L18.5 11H12l1-8.5z" />,
  },
  vin: {
    fillLayer: <rect x="3" y="5" width="18" height="14" rx="2.5" />,
    strokes: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2.5" />
        <path d="M7.5 9v6M10.5 9v6M13.5 9v6M16.5 9v6" />
      </>
    ),
  },
  search: {
    fillLayer: <circle cx="11" cy="11" r="6.8" />,
    strokes: (
      <>
        <circle cx="11" cy="11" r="6.8" />
        <path d="m20 20-3.8-3.8" />
      </>
    ),
  },
  clipboard: {
    fillLayer: <rect x="5" y="4.5" width="14" height="16.5" rx="2" />,
    strokes: (
      <>
        <rect x="8.5" y="2.5" width="7" height="3.5" rx="1" />
        <path d="M15.5 4.5H18a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2h2.5" />
      </>
    ),
  },
  car: {
    fillLayer: <path d="M5 13.5 6.5 9.2A2 2 0 0 1 8.4 7.8h7.2a2 2 0 0 1 1.9 1.4l1.5 4.3H5z" />,
    strokes: (
      <>
        <path d="M5 13.5 6.5 9.2A2 2 0 0 1 8.4 7.8h7.2a2 2 0 0 1 1.9 1.4l1.5 4.3" />
        <rect x="3" y="13" width="18" height="4.8" rx="1.8" />
        <circle cx="7.2" cy="18" r="1.7" />
        <circle cx="16.8" cy="18" r="1.7" />
      </>
    ),
  },
  truck: {
    fillLayer: <path d="M11 8h4.5l3 3.5V15H11V8z" />,
    strokes: (
      <>
        <path d="M2.5 15V9.8A1.3 1.3 0 0 1 3.8 8.5H11V15" />
        <path d="M11 8h4.4l3.1 3.5V15H2.5" />
        <circle cx="6.8" cy="16.5" r="2" />
        <circle cx="16.5" cy="16.5" r="2" />
      </>
    ),
  },
  suv: {
    fillLayer: <path d="M4.5 13.5 5.8 8.6A1.8 1.8 0 0 1 7.5 7.3h8.4a1.8 1.8 0 0 1 1.7 1.3l1.6 4.9H4.5z" />,
    strokes: (
      <>
        <path d="M3 14l1.3-5.2A1.8 1.8 0 0 1 6 7.5h10a1.8 1.8 0 0 1 1.7 1.3l1.7 4.2H21v3.8h-2M3 14h18" />
        <path d="M10 7.5V13.5M14.5 7.5V13.5" />
        <circle cx="7" cy="17" r="2" />
        <circle cx="17" cy="17" r="2" />
      </>
    ),
  },
  sedan: {
    fillLayer: <path d="M5.5 14 7 10.2a1.8 1.8 0 0 1 1.6-1h6.8a1.8 1.8 0 0 1 1.5.9l1.8 3.9H5.5z" />,
    strokes: (
      <>
        <path d="M3 14.5l1.8-4a2 2 0 0 1 1.8-1.2h8.5a2 2 0 0 1 1.7 1l2 2.4H21v3.1H3z" />
        <circle cx="7" cy="16.5" r="1.8" />
        <circle cx="17" cy="16.5" r="1.8" />
      </>
    ),
  },
  boat: {
    fillLayer: <path d="M3 14.5h18l-2 4H5.5L3 14.5z" />,
    strokes: (
      <>
        <path d="M3 14.5h18l-2 4H5.5L3 14.5z" />
        <path d="M7.5 14.5 10.5 9h5.5l2 5.5" />
        <path d="M3 20.5c1.5-.8 3-.8 4.5 0s3 .8 4.5 0 3-.8 4.5 0 3 .8 4.5 0" />
      </>
    ),
  },
  camper: {
    fillLayer: <path d="M4 17 12 6l8 11H4z" />,
    strokes: (
      <>
        <path d="M3 18h18" />
        <path d="M4.5 18 12 6.5 19.5 18" />
        <path d="M10 18l2-4.5 2 4.5" />
      </>
    ),
  },
  trailer: {
    fillLayer: <path d="M3 15V8.5a2 2 0 0 1 2-2h10.5a3 3 0 0 1 3 3V15H3z" />,
    strokes: (
      <>
        <path d="M3 15V8.5a2 2 0 0 1 2-2h10.5a3 3 0 0 1 3 3V15H3z" />
        <rect x="7" y="9.5" width="5" height="2.8" rx="0.8" />
        <path d="M18.5 14h3.5" />
        <circle cx="10.5" cy="16.5" r="2" />
      </>
    ),
  },
  heavyTruck: {
    fillLayer: <rect x="2.5" y="7" width="11.5" height="8" rx="1.5" />,
    strokes: (
      <>
        <rect x="2.5" y="7" width="11.5" height="8" rx="1.5" />
        <path d="M14 9.5h4l3 3V15h-7" />
        <circle cx="6.2" cy="16.8" r="1.8" />
        <circle cx="10.8" cy="16.8" r="1.8" />
        <circle cx="17.8" cy="16.8" r="1.8" />
      </>
    ),
  },
  camera: {
    fillLayer: <path d="M4 8.5a2 2 0 0 1 2-2h2l1.4-2h5.2L16 6.5h2a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8.5z" />,
    strokes: (
      <>
        <path d="M4 8.5a2 2 0 0 1 2-2h2l1.4-2h5.2L16 6.5h2a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8.5z" />
        <circle cx="12" cy="12.5" r="3" />
      </>
    ),
  },
  scale: {
    fillLayer: <path d="M5 18.5h14v2H5z" />,
    strokes: (
      <>
        <path d="M12 4v15M6 19.5h12M5 8l7-2 7 2" />
        <path d="M5 8 3.2 13h3.6L5 8zM19 8l-1.8 5h3.6L19 8z" />
      </>
    ),
  },
  target: {
    fillLayer: <circle cx="12" cy="12" r="8" />,
    strokes: (
      <>
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="12" cy="12" r="1" fill="currentColor" />
      </>
    ),
  },
  hitch: {
    fillLayer: <rect x="3" y="10" width="9" height="5" rx="1.2" />,
    strokes: (
      <>
        <rect x="3" y="10" width="9" height="5" rx="1.2" />
        <path d="M12 12.5h4.5a2 2 0 0 1 2 2V17h2.5" />
        <circle cx="19" cy="10" r="2.2" />
        <path d="M19 12.2V14.5" />
      </>
    ),
  },
  hitchBall: {
    fillLayer: <circle cx="12" cy="8.5" r="4.5" />,
    strokes: (
      <>
        <circle cx="12" cy="8.5" r="4.5" />
        <path d="M9.5 12.5h5v3h-5z" />
        <path d="M7 15.5h10M10.5 15.5V20h3v-4.5" />
      </>
    ),
  },
  ruler: {
    fillLayer: <path d="M5 4h4v11h11v4H5V4z" />,
    strokes: (
      <>
        <path d="M5 4h4v11h11v4H5V4z" />
        <path d="M5 8h2M5 12h2M13 19v-2M17 19v-2" />
      </>
    ),
  },
  cargo: {
    fillLayer: <path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5v-7z" />,
    strokes: (
      <>
        <path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5v-7z" />
        <path d="M4 8.5 12 13l8-4.5M12 13v7" />
      </>
    ),
  },
  link: {
    fillLayer: <rect x="8.5" y="9.5" width="7" height="5" rx="2.5" />,
    strokes: (
      <>
        <path d="M10 13.5a3.5 3.5 0 0 0 5 .4l2.5-2.5a3.5 3.5 0 0 0-5-5L11 7.9" />
        <path d="M14 10.5a3.5 3.5 0 0 0-5-.4L6.5 12.6a3.5 3.5 0 0 0 5 5l1.5-1.5" />
      </>
    ),
  },
  document: {
    fillLayer: <path d="M6 3.5h8l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5 19V5A1.5 1.5 0 0 1 6.5 3.5z" />,
    strokes: (
      <>
        <path d="M6.5 3.5h7.5l4.5 4.5V19a1.5 1.5 0 0 1-1.5 1.5H6.5A1.5 1.5 0 0 1 5 19V5a1.5 1.5 0 0 1 1.5-1.5z" />
        <path d="M14 3.5V8h4.5M8.5 12h7M8.5 15.5h5" />
      </>
    ),
  },
  printer: {
    fillLayer: <rect x="4" y="9" width="16" height="7" rx="2" />,
    strokes: (
      <>
        <path d="M7 9V4.5h10V9" />
        <rect x="4" y="9" width="16" height="7" rx="2" />
        <rect x="7" y="14" width="10" height="6" rx="1" />
      </>
    ),
  },
  shield: {
    fillLayer: <path d="M12 3 5 6v5.5c0 4.6 3 8.4 7 9.5 4-1.1 7-4.9 7-9.5V6l-7-3z" />,
    strokes: (
      <>
        <path d="M12 3 5 6v5.5c0 4.6 3 8.4 7 9.5 4-1.1 7-4.9 7-9.5V6l-7-3z" />
        <path d="m9.2 12 2 2 3.8-4" />
      </>
    ),
  },
  checkCircle: {
    fillLayer: <circle cx="12" cy="12" r="9" />,
    strokes: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8.8 12.2 2.2 2.2 4.3-4.6" />
      </>
    ),
  },
  alert: {
    fillLayer: <path d="M12 3.5 2.8 19.5h18.4L12 3.5z" />,
    strokes: (
      <>
        <path d="M12 3.5 2.8 19.5h18.4L12 3.5z" />
        <path d="M12 9.5v4.3" />
        <circle cx="12" cy="16.8" r="0.6" fill="currentColor" />
      </>
    ),
  },
  xCircle: {
    fillLayer: <circle cx="12" cy="12" r="9" />,
    strokes: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m9.2 9.2 5.6 5.6m0-5.6-5.6 5.6" />
      </>
    ),
  },
  bulb: {
    fillLayer: <path d="M12 3a6 6 0 0 0-3.5 10.9c.7.5 1 1.2 1 2.1h5c0-.9.3-1.6 1-2.1A6 6 0 0 0 12 3z" />,
    strokes: (
      <>
        <path d="M12 3a6 6 0 0 0-3.5 10.9c.7.5 1 1.2 1 2.1h5c0-.9.3-1.6 1-2.1A6 6 0 0 0 12 3z" />
        <path d="M9.5 18.5h5M10.5 21h3" />
      </>
    ),
  },
  chat: {
    fillLayer: <path d="M5 6h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9l-4 3v-3H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />,
    strokes: (
      <>
        <path d="M5 6h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9l-4 3v-3H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />
        <path d="M8.5 11.2h7M8.5 14h4.5" />
      </>
    ),
  },
  pin: {
    fillLayer: <path d="M12 3a5.5 5.5 0 0 0-5.5 5.5c0 4 5.5 11 5.5 11s5.5-7 5.5-11A5.5 5.5 0 0 0 12 3z" />,
    strokes: (
      <>
        <path d="M12 3a5.5 5.5 0 0 0-5.5 5.5c0 4 5.5 11 5.5 11s5.5-7 5.5-11A5.5 5.5 0 0 0 12 3z" />
        <circle cx="12" cy="8.5" r="2" />
      </>
    ),
  },
  star: {
    fillLayer: <path d="m12 3 2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.9-5.4 2.9 1-6-4.3-4.2 6-.9L12 3z" />,
    strokes: <path d="m12 3 2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.9-5.4 2.9 1-6-4.3-4.2 6-.9L12 3z" />,
  },
  signalOff: {
    fillLayer: <circle cx="12" cy="18" r="2" />,
    strokes: (
      <>
        <path d="M3 3l18 18" />
        <path d="M8.5 14.5a5 5 0 0 1 6.3-.6" />
        <path d="M5 11a10 10 0 0 1 5.2-2.4M14.7 8.9A10 10 0 0 1 19 11" />
        <circle cx="12" cy="18" r="1.5" fill="currentColor" />
      </>
    ),
  },
  video: {
    fillLayer: <rect x="3" y="6" width="13.5" height="12" rx="2" />,
    strokes: (
      <>
        <rect x="3" y="6" width="13.5" height="12" rx="2" />
        <path d="m16.5 10.5 4.5-2.5v8l-4.5-2.5" />
      </>
    ),
  },
  download: {
    fillLayer: <rect x="4" y="16" width="16" height="4" rx="1.5" />,
    strokes: (
      <>
        <path d="M12 4v11m0 0-4-4m4 4 4-4" />
        <path d="M4.5 16.5v2a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-2" />
      </>
    ),
  },
  clock: {
    fillLayer: <circle cx="12" cy="12" r="8.5" />,
    strokes: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5v4.8l3.2 1.9" />
      </>
    ),
  },
  book: {
    fillLayer: <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v16H6.5A2.5 2.5 0 0 0 4 21V5.5z" />,
    strokes: (
      <>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v16H6.5A2.5 2.5 0 0 0 4 21V5.5z" />
        <path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v16h5.5A2.5 2.5 0 0 1 20 21V5.5z" />
      </>
    ),
  },
  arrowUp: {
    fillLayer: <path d="M12 6.5 6.5 12h11L12 6.5z" />,
    strokes: (
      <>
        <path d="M12 18.5V6.5" />
        <path d="m6.5 12 5.5-5.5 5.5 5.5" />
      </>
    ),
  },
};

export interface TowIconProps {
  name: TowIconName;
  size?: number;
  duotone?: boolean;
  filled?: boolean;
  className?: string;
  strokeWidth?: number;
}

export function TowIcon({
  name,
  size = 16,
  duotone = true,
  filled = false,
  className = "",
  strokeWidth = 1.65,
}: TowIconProps) {
  const geom = ICON_GEOMETRY[name];
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 inline-block ${className}`}
    >
      {filled && geom.fillLayer ? (
        <g fill="currentColor" stroke="none">
          {geom.fillLayer}
        </g>
      ) : duotone && geom.fillLayer ? (
        <g fill="currentColor" fillOpacity={0.14} stroke="none">
          {geom.fillLayer}
        </g>
      ) : null}
      {geom.strokes}
    </svg>
  );
}
