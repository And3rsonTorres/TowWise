"use client";
/**
 * Renders the footer component for the application.
 * Includes copyright notice, photography credits, and non-affiliation disclaimer.
 */
import Link from "next/link";
import { useLocale } from "@/app/lib/i18n";

export default function Footer() {
  const { t } = useLocale();
  return (
    <footer className="w-full flex flex-col justify-center items-center bg-canvas/90 backdrop-blur-md text-ink font-medium py-5 px-4 border-t border-edge">
      <div className="flex flex-wrap items-center justify-center gap-3 text-xs mb-2">
        <Link href="/" className="text-ink-muted hover:text-accent transition-colors font-semibold">
          {t("footer.lookup")}
        </Link>
        <span aria-hidden="true" className="text-ink-subtle">·</span>
        <Link href="/guides" className="text-accent hover:underline transition-colors font-semibold">
          {t("footer.guides")}
        </Link>
      </div>
      <p className="text-sm text-ink">
        © 2024-{new Date().getFullYear()} · Anderson Torres ·{" "}
        <span className="text-accent font-semibold">TowWise</span>
      </p>
      <p className="text-xs text-ink-subtle mt-1">
        {t("footer.photos")}{" "}
        <Link
          className="underline decoration-teal-500/60 hover:text-accent transition-colors"
          href="https://unsplash.com/photos/aerial-photography-of-road-and-mountain-EKNVOn3zWUw"
          target="_blank"
          rel="noopener noreferrer"
        >
          Aiden Frazier
        </Link>{" "}
        &amp;{" "}
        <Link
          className="underline decoration-teal-500/60 hover:text-accent transition-colors"
          href="https://unsplash.com/photos/white-suv-on-road-near-mountain-during-daytime-Iib52-P3NO4"
          target="_blank"
          rel="noopener noreferrer"
        >
          Eugene Chystiakov
        </Link>
      </p>
      <p className="text-xs text-ink-subtle max-w-4xl text-center px-2 mt-2.5 leading-relaxed">
        {t("footer.disclaimer")}
      </p>
    </footer>
  );
}
