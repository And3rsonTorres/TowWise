"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MICRO_GUIDE_CATALOG, MicroGuideId, NARRATED_VIDEOS, NarratedVideoItem } from "./guideCatalog";
import { MicroGuideRenderer } from "./InteractiveMicroGuides";
import { useOnlineStatus } from "../../primitives/hooks";
import { SurfacePanel } from "../../primitives/CorePrimitives";

const GUIDE_ORDER: MicroGuideId[] = ["sticker-scan", "payload-trap", "tongue-sway", "hitch-wdh"];

function LazyBilingualVideoCard({ item, lang, isOnline }: { item: NarratedVideoItem; lang: "en" | "es"; isOnline: boolean }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoReady, setVideoReady] = useState(true);
  const [hasError, setHasError] = useState(false);
  const track = item[lang];

  useEffect(() => {
    setHasError(false);
    videoRef.current?.load();
  }, [lang, track.src]);

  // IntersectionObserver fallback when native HTMLMediaElement loading="lazy" is unsupported
  useEffect(() => {
    const el = videoRef.current;
    if (!el || typeof window === "undefined" || Object.hasOwn(HTMLMediaElement.prototype, "loading")) return;
    setVideoReady(false);
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVideoReady(true);
          obs.disconnect();
        }
      },
      { rootMargin: "200px 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <article className="bg-surface/95 border border-edge rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-xl">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/35">
            {item.aspect} · {track.durationSec}s · {lang.toUpperCase()}
          </span>
          <span className="text-[11px] font-mono text-ink-subtle">{item.enginesBadge}</span>
        </div>
        <h3 className="text-lg font-extrabold text-ink">{track.title}</h3>
        <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">{track.subtitle}</p>
      </div>

      <div className={`relative w-full rounded-xl overflow-hidden bg-surface-deep border border-edge flex items-center justify-center ${item.aspect === "9:16" ? "max-w-[300px] mx-auto aspect-[9/16]" : "aspect-video"}`}>
        {!isOnline || hasError ? (
          <div className="p-6 text-center space-y-2">
            <span className="text-teal-700 dark:text-teal-400 text-xs font-bold uppercase tracking-wider block">
              {!isOnline ? "Offline Field Mode Active" : "Video Asset Unavailable"}
            </span>
            <p className="text-xs text-ink-muted leading-relaxed">
              {!isOnline
                ? "Narrated MP4 videos stream on demand when online to keep the offline PWA cache tiny. All 4 interactive guides above remain 100% functional offline."
                : `Could not load ${track.src}. Use the offline interactive micro-guides above anytime.`}
            </p>
          </div>
        ) : (
          <video
            ref={videoRef}
            key={`${item.id}-${lang}`}
            controls
            playsInline
            preload="none"
            width={item.width}
            height={item.height}
            poster={videoReady ? track.poster : undefined}
            onError={() => setHasError(true)}
            className="w-full h-full object-contain bg-surface-deep"
            {...({ loading: "lazy" } as Record<string, string>)}
          >
            {videoReady && <source src={track.src} type="video/mp4" />}
            <track src={track.vtt} kind="captions" srcLang={lang} label={lang === "es" ? "Español" : "English"} default />
          </video>
        )}
      </div>
    </article>
  );
}

export default function GuidesHubClient() {
  const [activeGuide, setActiveGuide] = useState<MicroGuideId>("sticker-scan");
  const [videoLang, setVideoLang] = useState<"en" | "es">("en");
  const isOnline = useOnlineStatus();
  const currentMeta = MICRO_GUIDE_CATALOG[activeGuide];

  return (
    <main className="w-full max-w-5xl mx-auto px-4 py-8 sm:py-12 space-y-10 flex-1">
      <section className="space-y-3 text-center max-w-3xl mx-auto bg-surface-deep/80 backdrop-blur-md border border-edge/80 rounded-2xl p-6 sm:p-8 shadow-2xl">
        <span className="inline-block text-xs font-bold uppercase tracking-[0.16em] text-teal-700 dark:text-teal-400">
          TowWise Field Training &amp; Visual Studio
        </span>
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-ink">
          Interactive Towing <span className="text-teal-700 dark:text-teal-400">Guides</span>
        </h1>
        <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
          Master door-jamb payload limits, trailer sway physics, hitch drop measurement, and WDH leveling. Interactive micro-guides run 100% offline in the field; narrated EN &amp; ES walkthroughs stream on demand.
        </p>
        <div className="pt-1">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-500 text-slate-950 font-bold text-xs sm:text-sm hover:bg-teal-400 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1120]"
          >
            ← Back to Vehicle Lookup &amp; Calculator
          </Link>
        </div>
      </section>

      <section aria-labelledby="offline-guides-heading" className="space-y-5">
        <SurfacePanel variant="frosted" className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="offline-guides-heading" className="text-xl sm:text-2xl font-extrabold text-ink">
              Offline-Ready Interactive Micro-Guides
            </h2>
            <p className="text-xs sm:text-sm text-ink-muted mt-0.5">
              Cached directly in your browser — zero buffering at boat ramps, dealerships, or trailheads.
            </p>
          </div>
          <span className="text-[11px] font-mono font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-[#0B2529] border border-teal-500/50 px-3 py-1 rounded-full">
            4 / 4 · 100% Offline Ready
          </span>
        </SurfacePanel>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5" role="tablist" aria-label="Interactive micro-guides">
          {GUIDE_ORDER.map((id, idx) => {
            const meta = MICRO_GUIDE_CATALOG[id];
            const selected = id === activeGuide;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveGuide(id)}
                className={`text-left p-3.5 rounded-xl border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
                  selected
                    ? "bg-teal-50/95 dark:bg-[#0B262B]/95 border-teal-500 dark:border-teal-400 text-ink shadow-md dark:shadow-black/40"
                    : "bg-surface/95 border-edge text-ink-muted hover:border-edge-strong hover:text-ink"
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                  <span className="text-teal-700 dark:text-teal-400 font-bold">GUIDE 0{idx + 1}</span>
                  <span className="text-ink-subtle">Offline</span>
                </div>
                <span className="block text-sm font-bold leading-snug">{meta.shortLabel}</span>
                <span className="block text-[11px] text-ink-subtle mt-1 line-clamp-1">{meta.toolContext}</span>
              </button>
            );
          })}
        </div>

        <div role="tabpanel" className="bg-surface/95 border border-edge rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4">
          <div className="space-y-1 max-w-2xl border-b border-edge pb-4">
            <span className="text-[11px] uppercase tracking-wider font-bold text-teal-700 dark:text-teal-400">{currentMeta.toolContext}</span>
            <h3 className="text-lg sm:text-xl font-extrabold text-ink">{currentMeta.title}</h3>
            <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">{currentMeta.summary}</p>
          </div>
          <MicroGuideRenderer guideId={activeGuide} />
          <div className="p-3.5 rounded-xl bg-surface-deep border border-teal-500/30 text-xs sm:text-sm text-ink-muted leading-relaxed">
            <strong className="text-teal-700 dark:text-teal-400">Key Takeaway:</strong> {currentMeta.keyTakeaway}
          </div>
        </div>
      </section>

      <section aria-labelledby="video-studio-heading" className="space-y-5">
        <SurfacePanel variant="frosted" className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="video-studio-heading" className="text-xl sm:text-2xl font-extrabold text-ink">
              Narrated Walkthrough &amp; Safety Short
            </h2>
            <p className="text-xs sm:text-sm text-ink-muted mt-0.5">
              Bilingual English &amp; Spanish local Kokoro voiceover with synced captions. Lazy-loaded to conserve mobile bandwidth.
            </p>
          </div>
          <div className="inline-flex items-center p-1 rounded-xl bg-surface border border-edge" role="group" aria-label="Video narration language">
            {(["en", "es"] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setVideoLang(code)}
                aria-pressed={videoLang === code}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${
                  videoLang === code ? "bg-teal-500 text-slate-950" : "text-ink-muted hover:text-ink"
                }`}
              >
                {code === "en" ? "English (EN)" : "Español (ES)"}
              </button>
            ))}
          </div>
        </SurfacePanel>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7">
            <LazyBilingualVideoCard item={NARRATED_VIDEOS[0]} lang={videoLang} isOnline={isOnline} />
          </div>
          <div className="lg:col-span-5">
            <LazyBilingualVideoCard item={NARRATED_VIDEOS[1]} lang={videoLang} isOnline={isOnline} />
          </div>
        </div>
      </section>
    </main>
  );
}
