export type MicroGuideId =
  | "sticker-scan"
  | "tongue-sway"
  | "hitch-wdh"
  | "payload-trap";

export interface MicroGuideMeta {
  id: MicroGuideId;
  title: string;
  shortLabel: string;
  durationLabel: string;
  toolContext: string;
  summary: string;
  keyTakeaway: string;
}

export const MICRO_GUIDE_CATALOG: Record<MicroGuideId, MicroGuideMeta> = {
  "sticker-scan": {
    id: "sticker-scan",
    title: "Door-Jamb, RPO & Hitch Scan Guide",
    shortLabel: "Where to Scan",
    durationLabel: "Offline · Interactive",
    toolContext: "3-Tier Camera Tow Scanner",
    summary:
      "Locate the three exact factory labels that determine real payload, axle ratio, and factory tow package codes in seconds.",
    keyTakeaway:
      "The yellow/white driver B-pillar sticker gives your truck's exact factory payload — never guess from a generic brochure.",
  },
  "tongue-sway": {
    id: "tongue-sway",
    title: "Tongue Weight & Trailer Sway Physics",
    shortLabel: "Sway Physics",
    durationLabel: "Offline · Interactive",
    toolContext: "Tongue Weight & Hitch Advisor",
    summary:
      "Drag cargo weight forward and backward to see why dropping below 10% tongue weight triggers dangerous highway fishtailing.",
    keyTakeaway:
      "Keep 10%–15% of loaded trailer weight on the hitch ball (12% sweet spot) and place heavy gear ahead of the trailer axle.",
  },
  "hitch-wdh": {
    id: "hitch-wdh",
    title: "Hitch Drop Measurement & WDH Leveling",
    shortLabel: "Measure & WDH",
    durationLabel: "Offline · Interactive",
    toolContext: "WDH & Hitch Leveling Simulator",
    summary:
      "Follow the 3-step physical tape-measure check (Coupler C vs. Receiver Roof H minus squat) and see how WDH trunnion bars restore front steering grip.",
    keyTakeaway:
      "Measure on flat concrete with the trailer frame level, subtract ~1.25 in for loaded squat, and target 50%–100% Front Axle Load Restoration with WDH.",
  },
  "payload-trap": {
    id: "payload-trap",
    title: "The 80% Safety Rule & Payload Trap",
    shortLabel: "80% & Payload Trap",
    durationLabel: "Offline · Interactive",
    toolContext: "80% Rule & Payload Calculator",
    summary:
      "See why a '10,000 lb Max Tow' truck runs out of door-jamb payload before hitting its brochure tow limit once passengers, cargo, and tongue weight stack up.",
    keyTakeaway:
      "Subtract passengers, gear, hitch hardware, and 12% tongue weight from door-jamb payload first — and keep continuous towing at or below 80% of rated capacity.",
  },
};

export interface NarratedVideoTrack {
  title: string;
  subtitle: string;
  durationSec: number;
  src: string;
  poster: string;
  vtt: string;
}

export interface NarratedVideoItem {
  id: "walkthrough" | "payload-trap-short";
  aspect: "16:9" | "9:16";
  width: number;
  height: number;
  enginesBadge: string;
  en: NarratedVideoTrack;
  es: NarratedVideoTrack;
}

export const NARRATED_VIDEOS: NarratedVideoItem[] = [
  {
    id: "walkthrough",
    aspect: "16:9",
    width: 1280,
    height: 720,
    enginesBadge: "bang-motion + explainroo",
    en: {
      title: "TowWise v3 Complete Walkthrough",
      subtitle:
        "Offline VIN decoding, Adaptive Tow Package Wizard, 3-Tier Camera Scanner, 80% Safety Rule, and WDH Axle Simulator.",
      durationSec: 105,
      src: "/media/towwise-v3-walkthrough-en.mp4",
      poster: "/media/towwise-v3-walkthrough-poster-en.jpg",
      vtt: "/media/towwise-v3-walkthrough-en.vtt",
    },
    es: {
      title: "Guía Completa de TowWise v3",
      subtitle:
        "Decodificación VIN sin conexión, asistente de paquetes de remolque, escáner de etiquetas, regla del 80% y simulador WDH.",
      durationSec: 88,
      src: "/media/towwise-v3-walkthrough-es.mp4",
      poster: "/media/towwise-v3-walkthrough-poster-es.jpg",
      vtt: "/media/towwise-v3-walkthrough-es.vtt",
    },
  },
  {
    id: "payload-trap-short",
    aspect: "9:16",
    width: 720,
    height: 1280,
    enginesBadge: "stick-figure + explainroo + bang-motion",
    en: {
      title: "The 10,000 lb Payload Trap (Short)",
      subtitle:
        "Why a 10,000 lb brochure tow rating gets overloaded by family + tongue weight first — and how TowWise v3 catches it in seconds.",
      durationSec: 50,
      src: "/media/towwise-payload-trap-short-en.mp4",
      poster: "/media/towwise-payload-trap-short-poster-en.jpg",
      vtt: "/media/towwise-payload-trap-short-en.vtt",
    },
    es: {
      title: "La Trampa de Carga Útil de 10,000 lb (Short)",
      subtitle:
        "Por qué una camioneta con capacidad de 10,000 lb se sobrecarga primero por peso útil y lengua — y cómo TowWise v3 lo evita.",
      durationSec: 46,
      src: "/media/towwise-payload-trap-short-es.mp4",
      poster: "/media/towwise-payload-trap-short-poster-es.jpg",
      vtt: "/media/towwise-payload-trap-short-es.vtt",
    },
  },
];
