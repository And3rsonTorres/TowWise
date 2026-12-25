"use client";
/**
 * Renders the footer component for the application.
 * Includes navigation links, copyright notice, and non-affiliation disclaimer.
 */
import Link from "next/link";
import { useLocale } from "@/app/lib/i18n";
import { useContactModal } from "./ContactModalProvider";

export default function Footer() {
  const { t } = useLocale();
  const { openContactModal } = useContactModal();

  return (
    <footer className="w-full flex flex-col justify-center items-center bg-canvas text-ink font-medium pt-5 pb-20 sm:pb-6 px-4 border-t border-edge">
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-xs mb-2">
        <Link href="/" className="text-ink-muted hover:text-accent transition-colors font-semibold">
          {t("footer.lookup")}
        </Link>
        <span aria-hidden="true" className="text-ink-subtle">·</span>
        <Link href="/vehicles" className="text-ink-muted hover:text-accent transition-colors font-semibold">
          {t("footer.vehicles")}
        </Link>
        <span aria-hidden="true" className="text-ink-subtle">·</span>
        <Link href="/tow-capacity" className="text-ink-muted hover:text-accent transition-colors font-semibold">
          {t("footer.towFinder")}
        </Link>
        <span aria-hidden="true" className="text-ink-subtle">·</span>
        <Link href="/compare" className="text-ink-muted hover:text-accent transition-colors font-semibold">
          {t("footer.compare")}
        </Link>
        <span aria-hidden="true" className="text-ink-subtle">·</span>
        <Link href="/guides" className="text-accent hover:underline transition-colors font-semibold">
          {t("footer.guides")}
        </Link>
        <span aria-hidden="true" className="text-ink-subtle">·</span>
        <Link href="/#methodology-faq" className="text-ink-muted hover:text-accent transition-colors font-semibold">
          {t("footer.methodology")}
        </Link>
        <span aria-hidden="true" className="text-ink-subtle">·</span>
        <button
          type="button"
          onClick={() => openContactModal(null)}
          className="text-ink-muted hover:text-accent transition-colors font-semibold cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded px-1"
        >
          {t("footer.feedback")}
        </button>
      </div>
      <p className="text-sm text-ink">
        © 2024-{new Date().getFullYear()} · Anderson Torres ·{" "}
        <span className="text-accent font-semibold">TowWise</span>
      </p>
      <p className="text-xs text-ink-subtle max-w-4xl text-center px-2 mt-2.5 leading-relaxed">
        {t("footer.disclaimer")}
      </p>
    </footer>
  );
}
