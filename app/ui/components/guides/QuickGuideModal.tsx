"use client";

import React, { useEffect, useId, useRef } from "react";
import Link from "next/link";
import { MICRO_GUIDE_CATALOG, MicroGuideId } from "./guideCatalog";
import { MicroGuideRenderer } from "./InteractiveMicroGuides";

interface QuickGuideButtonProps {
  guideId: MicroGuideId;
  label?: string;
  compact?: boolean;
}

/**
 * Contextual trigger + native top-layer <dialog> micro-guide modal.
 * Follows modern-web-guidance `dialog`: native showModal(), no redundant
 * role="dialog"/aria-modal, level-1 modal heading, closedby="any" with Safari
 * pointerdown/pointerup outside-click fallback.
 */
export default function QuickGuideButton({
  guideId,
  label,
  compact = false,
}: QuickGuideButtonProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const guide = MICRO_GUIDE_CATALOG[guideId];

  // Safari fallback for closedby="any" (modern-web-guidance: dialog)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || typeof window === "undefined") return;
    if ("closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, []);

  const handleOpen = () => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className={`inline-flex items-center gap-1.5 rounded-lg border border-teal-500/40 bg-teal-500/10 text-teal-300 hover:bg-teal-500/20 hover:border-teal-400/70 transition-colors font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 ${
          compact ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-xs"
        }`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="w-3.5 h-3.5 shrink-0 text-teal-400"
        >
          <path
            fillRule="evenodd"
            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h.253a.25.25 0 01.244.304l-.459 2.066A1.75 1.75 0 0010.747 15H11a.75.75 0 000-1.5h-.253a.25.25 0 01-.244-.304l.459-2.066A1.75 1.75 0 009.253 9H9z"
            clipRule="evenodd"
          />
        </svg>
        <span>{label || `Quick Guide: ${guide.shortLabel}`}</span>
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className="tow-guide-dialog w-full"
        {...({ closedby: "any" } as Record<string, string>)}
      >
        <div className="bg-[#0F172A] border border-slate-700/90 rounded-2xl shadow-2xl shadow-black/70 overflow-hidden flex flex-col max-h-[88dvh]">
          {/* Modal Header */}
          <div className="px-5 py-4 bg-[#0B1120] border-b border-slate-800 flex items-start justify-between gap-4">
            <div>
              <span className="text-[10px] uppercase tracking-[0.14em] font-bold text-teal-400 block">
                {guide.durationLabel} · {guide.toolContext}
              </span>
              <h1 id={titleId} className="text-lg sm:text-xl font-extrabold text-white mt-0.5">
                {guide.title}
              </h1>
            </div>

            <form method="dialog">
              <button
                type="submit"
                autoFocus
                aria-label="Close quick guide"
                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center justify-center font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
              >
                ✕
              </button>
            </form>
          </div>

          {/* Interactive Micro-Guide Body */}
          <div className="p-5 overflow-y-auto space-y-4">
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {guide.summary}
            </p>
            <MicroGuideRenderer guideId={guideId} />
          </div>

          {/* Modal Footer */}
          <div className="px-5 py-3.5 bg-[#0B1120] border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-teal-200/90 max-w-md leading-snug">
              <strong className="text-teal-400">Rule of thumb:</strong> {guide.keyTakeaway}
            </p>
            <Link
              href="/guides"
              onClick={() => dialogRef.current?.close()}
              className="text-xs font-bold text-teal-300 hover:text-teal-200 underline decoration-teal-500/60 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 rounded px-1"
            >
              Open Full Guides Hub →
            </Link>
          </div>
        </div>
      </dialog>
    </>
  );
}
