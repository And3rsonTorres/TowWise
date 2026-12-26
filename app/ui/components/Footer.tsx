"use client";
/**
 * Renders the structured multi-column product footer for TowWise.
 * Includes brand summary, organized route groups, copyright notice,
 * and non-affiliation safety disclaimer.
 */
import Link from "next/link";
import { useLocale } from "@/app/lib/i18n";
import { useContactModal } from "./ContactModalProvider";
import { towCapacityPath } from "@/app/lib/utils/VehicleSlugs";

export default function Footer() {
  const { t } = useLocale();
  const { openContactModal } = useContactModal();

  return (
    <footer className="w-full bg-surface-deep text-ink border-t border-edge pt-10 pb-20 sm:pb-8 px-4">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-edge">
          {/* Brand & Provenance Column */}
          <div className="md:col-span-5 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/"
                className="text-xl font-black tracking-tight text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
              >
                Tow<span className="text-accent">Wise</span>
              </Link>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold text-accent bg-teal-500/10 dark:bg-teal-400/10 border border-teal-600/30 dark:border-teal-400/35">
                {t("footer.pwaBadge")}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-ink-muted leading-relaxed max-w-sm">
              {t("footer.summary")}
            </p>
            <p className="text-[11px] font-mono text-ink-subtle">
              {t("discover.provenance")}
            </p>
          </div>

          {/* Tools Column */}
          <div className="md:col-span-2 space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink-subtle">
              {t("footer.colTools")}
            </h2>
            <ul className="space-y-2 text-xs sm:text-sm font-medium">
              <li>
                <Link href="/" className="text-ink-muted hover:text-accent transition-colors">
                  {t("footer.lookup")}
                </Link>
              </li>
              <li>
                <Link href="/tow-capacity" className="text-ink-muted hover:text-accent transition-colors">
                  {t("footer.towFinder")}
                </Link>
              </li>
              <li>
                <Link href="/compare" className="text-ink-muted hover:text-accent transition-colors">
                  {t("footer.compare")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Browse Vehicles Column */}
          <div className="md:col-span-3 space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink-subtle">
              {t("footer.colBrowse")}
            </h2>
            <ul className="space-y-2 text-xs sm:text-sm font-medium">
              <li>
                <Link href="/vehicles" className="text-ink-muted hover:text-accent transition-colors">
                  {t("footer.vehicles")}
                </Link>
              </li>
              <li>
                <Link href={towCapacityPath(5000)} className="text-ink-muted hover:text-accent transition-colors">
                  5,000 lbs · {t("tier.label.5000")}
                </Link>
              </li>
              <li>
                <Link href={towCapacityPath(7500)} className="text-ink-muted hover:text-accent transition-colors">
                  7,500 lbs · {t("tier.label.7500")}
                </Link>
              </li>
              <li>
                <Link href={towCapacityPath(10000)} className="text-ink-muted hover:text-accent transition-colors">
                  10,000 lbs · {t("tier.label.10000")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Resources Column */}
          <div className="md:col-span-2 space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink-subtle">
              {t("footer.colResources")}
            </h2>
            <ul className="space-y-2 text-xs sm:text-sm font-medium">
              <li>
                <Link href="/guides" className="text-accent hover:underline transition-colors font-semibold">
                  {t("footer.guides")}
                </Link>
              </li>
              <li>
                <Link href="/#methodology-faq" className="text-ink-muted hover:text-accent transition-colors">
                  {t("footer.methodology")}
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openContactModal(null)}
                  className="text-ink-muted hover:text-accent transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                >
                  {t("footer.feedback")}
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Legal & Disclaimer Bar */}
        <div className="space-y-2 text-center sm:text-left">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-ink-muted">
            <p className="font-medium text-ink">
              © 2024–{new Date().getFullYear()} · Anderson Torres ·{" "}
              <span className="text-accent font-bold">TowWise</span>
            </p>
            <p className="font-mono text-[11px] text-ink-subtle">
              {t("nav.tagline")}
            </p>
          </div>
          <p className="text-xs text-ink-subtle leading-relaxed">
            {t("footer.disclaimer")}
          </p>
        </div>
      </div>
    </footer>
  );
}
