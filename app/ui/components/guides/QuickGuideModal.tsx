"use client";

import React, { useId, useRef } from "react";
import Link from "next/link";
import { getMicroGuideMeta, MicroGuideId } from "./guideCatalog";
import { MicroGuideRenderer } from "./InteractiveMicroGuides";
import { useDialogLightDismiss } from "../../primitives/hooks";
import { useLocale } from "@/app/lib/i18n";

/**
 * Contextual trigger + native top-layer <dialog> micro-guide modal.
 * Follows modern-web-guidance `dialog`: native showModal(), no redundant
 * role="dialog"/aria-modal, level-1 heading, closedby="any" + Safari fallback.
 */
export default function QuickGuideButton({
  guideId,
  label,
  compact = false,
}: {
  guideId: MicroGuideId;
  label?: string;
  compact?: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const { locale, t } = useLocale();
  const guide = getMicroGuideMeta(guideId, locale);

  useDialogLightDismiss(dialogRef);

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current && !dialogRef.current.open && dialogRef.current.showModal()}
        className={`inline-flex items-center gap-1.5 rounded-full border border-teal-400 dark:border-teal-600 bg-teal-50 dark:bg-teal-950/60 text-accent hover:bg-teal-100 dark:hover:bg-teal-900/60 transition-colors font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
          compact ? "px-3 py-1 text-xs" : "px-3.5 py-1.5 text-xs"
        }`}
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 shrink-0 text-accent">
          <path
            fillRule="evenodd"
            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h.253a.25.25 0 01.244.304l-.459 2.066A1.75 1.75 0 0010.747 15H11a.75.75 0 000-1.5h-.253a.25.25 0 01-.244-.304l.459-2.066A1.75 1.75 0 009.253 9H9z"
            clipRule="evenodd"
          />
        </svg>
        <span>{label || t("guides.quickPrefix", { label: guide.shortLabel })}</span>
      </button>

      <dialog ref={dialogRef} aria-labelledby={titleId} className="tow-guide-dialog w-full" {...({ closedby: "any" } as Record<string, string>)}>
        <div className="bg-surface border border-edge-strong rounded-2xl shadow-2xl shadow-black/30 dark:shadow-black/70 overflow-hidden flex flex-col max-h-[88dvh]">
          <div className="px-5 py-4 bg-surface-deep border-b border-edge flex items-start justify-between gap-4">
            <div>
              <span className="text-xs uppercase tracking-[0.14em] font-bold text-accent block">
                {guide.durationLabel} · {guide.toolContext}
              </span>
              <h1 id={titleId} className="text-lg sm:text-xl font-extrabold text-ink mt-0.5">
                {guide.title}
              </h1>
            </div>
            <form method="dialog">
              <button
                type="submit"
                autoFocus
                aria-label={t("guides.close")}
                className="w-8 h-8 rounded-full bg-surface-raised hover:opacity-90 border border-edge-strong text-ink flex items-center justify-center font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                ✕
              </button>
            </form>
          </div>

          <div className="p-5 overflow-y-auto space-y-4">
            <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">{guide.summary}</p>
            <MicroGuideRenderer guideId={guideId} />
          </div>

          <div className="px-5 py-3.5 bg-surface-deep border-t border-edge flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-muted max-w-md leading-snug">
              <strong className="text-accent">{t("guides.ruleOfThumb")}</strong> {guide.keyTakeaway}
            </p>
            <Link
              href="/guides"
              onClick={() => dialogRef.current?.close()}
              className="text-xs font-bold text-accent hover:underline decoration-teal-500/60 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 rounded px-1"
            >
              {t("guides.openHub")}
            </Link>
          </div>
        </div>
      </dialog>
    </>
  );
}
