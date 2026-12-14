"use client";

import React, { useId, useRef, useState } from "react";
import { TowIcon } from "../primitives/TowIcons";
import { useLocale, type MessageKey } from "@/app/lib/i18n";
import { useContactModal } from "./ContactModalProvider";

const FAQ_ITEMS: { q: MessageKey; a: MessageKey }[] = [
  { q: "faq.q1", a: "faq.a1" },
  { q: "faq.q2", a: "faq.a2" },
  { q: "faq.q3", a: "faq.a3" },
  { q: "faq.q4", a: "faq.a4" },
  { q: "faq.q5", a: "faq.a5" },
  { q: "faq.q6", a: "faq.a6" },
];

/**
 * Calculation Sources & Verification Disclosure FAQ.
 * Built with non-exclusive adjacent <details>/<summary> elements following
 * modern-web-guidance `accordion`: no headings inside <summary>, inline-start
 * rotating chevron marker, and an aria-expanded synced Expand/Collapse All control.
 */
export default function CalculationFaq() {
  const { t } = useLocale();
  const { openContactModal } = useContactModal();
  const headingId = useId();
  const listRef = useRef<HTMLDivElement | null>(null);
  const [allExpanded, setAllExpanded] = useState(false);

  const syncExpandedState = () => {
    const root = listRef.current;
    if (!root) return;
    const items = Array.from(root.querySelectorAll<HTMLDetailsElement>(":scope > details"));
    setAllExpanded(items.length > 0 && items.every((el) => el.open));
  };

  const handleToggleAll = () => {
    const root = listRef.current;
    if (!root) return;
    const nextOpen = !allExpanded;
    for (const el of root.querySelectorAll<HTMLDetailsElement>(":scope > details")) {
      el.open = nextOpen;
    }
    setAllExpanded(nextOpen);
  };

  return (
    <section
      id="methodology-faq"
      aria-labelledby={headingId}
      className="w-full max-w-4xl mx-auto px-4 mt-10 mb-6 scroll-mt-20"
    >
      <div className="bg-surface border border-edge shadow-md rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-accent">
              <TowIcon name="book" size={14} />
              <span>{t("faq.eyebrow")}</span>
            </span>
            <h2 id={headingId} className="text-xl sm:text-2xl font-extrabold text-ink mt-1">
              {t("faq.title")}
            </h2>
            <p className="text-xs sm:text-sm text-ink-muted mt-1 max-w-2xl leading-relaxed">
              {t("faq.subtitle")}
            </p>
          </div>

          <button
            type="button"
            aria-expanded={allExpanded}
            onClick={handleToggleAll}
            className="self-start sm:self-end shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold text-ink bg-surface-raised border border-edge-strong hover:border-accent transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {allExpanded ? t("faq.collapseAll") : t("faq.expandAll")}
          </button>
        </div>

        {/* Always-visible 3-step physical vehicle verification checklist */}
        <div className="p-4 rounded-xl bg-teal-50/70 dark:bg-teal-950/40 border border-teal-400/70 dark:border-teal-700 space-y-2.5">
          <p className="text-xs sm:text-sm font-bold text-accent inline-flex items-center gap-2">
            <TowIcon name="shield" size={16} />
            <span>{t("faq.verifyBannerTitle")}</span>
          </p>
          <ol className="space-y-1.5 text-xs sm:text-sm text-ink-muted leading-relaxed list-decimal list-inside">
            <li>{t("faq.verifyStep1")}</li>
            <li>{t("faq.verifyStep2")}</li>
            <li>{t("faq.verifyStep3")}</li>
          </ol>
        </div>

        {/* Non-exclusive native <details> FAQ items */}
        <div ref={listRef} className="divide-y divide-edge rounded-xl border border-edge overflow-hidden">
          {FAQ_ITEMS.map((item) => (
            <details
              key={item.q}
              onToggle={syncExpandedState}
              className="tow-faq-item bg-surface group"
            >
              <summary className="px-4 py-3.5 text-sm sm:text-base font-semibold text-ink hover:bg-surface-deep/70 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent">
                <span>{t(item.q)}</span>
              </summary>
              <div className="px-4 pb-4 pt-1 pl-10 text-xs sm:text-sm text-ink-muted leading-relaxed">
                {t(item.a)}
              </div>
            </details>
          ))}
        </div>

        {/* Subtle footer link to on-demand Feedback modal */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-ink-muted">
          <span>{t("faq.ctaNote")}</span>
          <button
            type="button"
            onClick={() => openContactModal(null)}
            className="inline-flex items-center gap-1.5 font-semibold text-accent hover:underline underline-offset-2 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded px-1.5 py-0.5"
          >
            <TowIcon name="chat" size={14} />
            <span>{t("faq.ctaBtn")}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
