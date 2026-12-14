"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getMicroGuideMeta, GUIDE_ORDER, MicroGuideId, NARRATED_VIDEOS, NarratedVideoItem } from "./guideCatalog";
import { MicroGuideRenderer } from "./InteractiveMicroGuides";
import { useOnlineStatus } from "../../primitives/hooks";
import { SurfacePanel } from "../../primitives/CorePrimitives";
import { TowIcon } from "../../primitives/TowIcons";
import { useLocale } from "@/app/lib/i18n";

function LazyBilingualVideoCard({ item, lang, isOnline }: { item: NarratedVideoItem; lang: "en" | "es"; isOnline: boolean }) {
  const { t } = useLocale();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);
  const [errorSrc, setErrorSrc] = useState<string | null>(null);
  const track = item[lang];
  const hasError = errorSrc === track.src;
  const isVertical = item.aspect === "9:16";

  useEffect(() => {
    if (!cardRef.current || typeof IntersectionObserver === "undefined") {
      const id = window.setTimeout(() => setInView(true), 0);
      return () => window.clearTimeout(id);
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          obs.disconnect();
        }
      },
      { rootMargin: "200px" }
    );
    obs.observe(cardRef.current);
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={cardRef} className="bg-surface border border-edge rounded-2xl p-4 sm:p-5 flex flex-col gap-3 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-mono font-bold uppercase tracking-wider text-accent bg-teal-50 dark:bg-teal-950/70 border border-teal-400 dark:border-teal-600 px-2.5 py-0.5 rounded-full">
          {item.aspect} · {track.durationSec}s · {lang.toUpperCase()}
        </span>
        <span className="text-xs font-mono text-ink-subtle">{item.enginesBadge}</span>
      </div>
      <div>
        <h3 className="text-lg font-extrabold text-ink">{track.title}</h3>
        <p className="text-xs sm:text-sm text-ink-muted mt-1 leading-relaxed">{track.subtitle}</p>
      </div>
      <div
        className={`relative w-full overflow-hidden rounded-xl border border-edge bg-surface-deep flex items-center justify-center ${
          isVertical ? "max-w-[300px] mx-auto aspect-[9/16]" : "aspect-video"
        }`}
      >
        {!isOnline || hasError ? (
          <div className="p-6 text-center space-y-2 flex flex-col items-center">
            <TowIcon name={!isOnline ? "signalOff" : "video"} size={28} className="text-accent" />
            <p className="text-xs text-ink-muted max-w-xs mx-auto leading-relaxed">
              {!isOnline ? t("guides.offlineVideo") : t("guides.videoErr", { src: track.src })}
            </p>
          </div>
        ) : inView ? (
          <video
            key={`${item.id}-${lang}`}
            controls
            playsInline
            preload="metadata"
            poster={track.poster}
            width={item.width}
            height={item.height}
            onError={() => setErrorSrc(track.src)}
            className="w-full h-full object-contain bg-black"
          >
            <source src={track.src} type="video/mp4" />
            <track src={track.vtt} kind="captions" srcLang={lang} label={lang === "es" ? "Español" : "English"} default />
          </video>
        ) : (
          <div className="text-xs text-ink-subtle font-mono">{t("guides.loadingPlayer")}</div>
        )}
      </div>
    </div>
  );
}

export default function GuidesHubClient() {
  const { locale, setLocale, t } = useLocale();
  const [activeGuide, setActiveGuide] = useState<MicroGuideId>("sticker-scan");
  const isOnline = useOnlineStatus();
  const currentMeta = getMicroGuideMeta(activeGuide, locale);

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-4 pt-8 pb-16 space-y-12">
      <section className="text-center space-y-3 max-w-3xl mx-auto">
        <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-surface border border-teal-500/50 text-xs font-semibold text-accent shadow-sm">
          {t("guides.eyebrow")}
        </span>
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-ink">
          {t("guides.headingPre")} <span className="text-accent">{t("guides.headingAccent")}</span>
        </h1>
        <p className="text-sm sm:text-base text-ink-muted leading-relaxed">{t("guides.intro")}</p>
        <div className="pt-1 flex justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-teal-700 hover:bg-teal-800 text-white dark:bg-teal-500 dark:hover:bg-teal-400 dark:text-slate-950 font-bold text-xs sm:text-sm transition-colors shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
          >
            {t("guides.backBtn")}
          </Link>
        </div>
      </section>

      <section aria-labelledby="offline-guides-heading" className="space-y-5">
        <SurfacePanel variant="frosted" className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="offline-guides-heading" className="text-xl sm:text-2xl font-extrabold text-ink">
              {t("guides.microHeading")}
            </h2>
            <p className="text-xs sm:text-sm text-ink-muted mt-0.5">{t("guides.microSub")}</p>
          </div>
          <span className="text-xs font-mono font-bold text-accent bg-teal-50 dark:bg-teal-950/70 border border-teal-400 dark:border-teal-600 px-3 py-1 rounded-full">
            {t("guides.microBadge")}
          </span>
        </SurfacePanel>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5" role="tablist" aria-label={t("guides.microHeading")}>
          {GUIDE_ORDER.map((id, idx) => {
            const meta = getMicroGuideMeta(id, locale);
            const selected = id === activeGuide;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveGuide(id)}
                className={`text-left p-3.5 rounded-xl border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  selected
                    ? "bg-teal-50 dark:bg-teal-950/70 border-accent text-ink shadow-md dark:shadow-black/40"
                    : "bg-surface border-edge text-ink-muted hover:border-edge-strong hover:text-ink"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-mono mb-1">
                  <span className="text-accent font-bold">{t("guides.guideNum", { n: idx + 1 })}</span>
                  <span className="text-ink-subtle">{t("guides.offline")}</span>
                </div>
                <span className="block text-sm font-bold leading-snug">{meta.shortLabel}</span>
                <span className="block text-xs text-ink-subtle mt-1 line-clamp-1">{meta.toolContext}</span>
              </button>
            );
          })}
        </div>

        <div className="bg-surface border border-edge rounded-2xl p-4 sm:p-6 shadow-md space-y-4">
          <div className="border-b border-edge pb-3.5">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-accent">
              {currentMeta.durationLabel} · {currentMeta.toolContext}
            </span>
            <h3 className="text-lg sm:text-xl font-extrabold text-ink">{currentMeta.title}</h3>
            <p className="text-xs sm:text-sm text-ink-muted mt-1">{currentMeta.summary}</p>
          </div>
          <MicroGuideRenderer guideId={activeGuide} />
          <div className="p-3.5 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-400 dark:border-teal-700 text-xs text-ink-muted">
            <strong className="text-accent">{t("guides.ruleOfThumb")}</strong> {currentMeta.keyTakeaway}
          </div>
        </div>
      </section>

      <section aria-labelledby="video-studio-heading" className="space-y-5">
        <SurfacePanel variant="frosted" className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="video-studio-heading" className="text-xl sm:text-2xl font-extrabold text-ink">
              {t("guides.videoHeading")}
            </h2>
            <p className="text-xs sm:text-sm text-ink-muted mt-0.5">{t("guides.videoSub")}</p>
          </div>
          <div className="inline-flex items-center p-1 rounded-full bg-surface-deep border border-edge-strong" role="group" aria-label={t("guides.narrationAria")}>
            {(["en", "es"] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                aria-pressed={locale === lang}
                onClick={() => setLocale(lang)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  locale === lang
                    ? "bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950 shadow"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {lang === "en" ? "EN · English" : "ES · Español"}
              </button>
            ))}
          </div>
        </SurfacePanel>

        <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-5 items-start">
          {NARRATED_VIDEOS.map((video) => (
            <LazyBilingualVideoCard key={video.id} item={video} lang={locale} isOnline={isOnline} />
          ))}
        </div>
      </section>
    </main>
  );
}
