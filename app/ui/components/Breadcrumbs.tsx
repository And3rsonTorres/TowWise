/**
 * Semantic Breadcrumb navigation following modern-web-guidance `breadcrumbs`:
 * - `<nav aria-label="Breadcrumbs">` with `<ol>` of `<a>` links
 * - Current page marked with `aria-current="page"` as a link (not plain text)
 * - Decorative separators generated purely via CSS `content: "/" / ""` (never read by screen readers)
 * - Emits matching `BreadcrumbList` JSON-LD for search engines
 */
import React from "react";
import Link from "next/link";
import JsonLd from "./JsonLd";

export interface BreadcrumbItem {
  label: string;
  href: string;
}

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://tow-wise.vercel.app").replace(/\/+$/, "");

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
}

export default function Breadcrumbs({ items, className = "" }: BreadcrumbsProps) {
  if (!items.length) return null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.label,
      item: item.href.startsWith("http") ? item.href : `${SITE_URL}${item.href}`,
    })),
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <nav aria-label="Breadcrumbs" className={`tw-breadcrumb text-xs sm:text-sm ${className}`}>
        <ol>
          {items.map((item, idx) => {
            const isLast = idx === items.length - 1;
            return (
              <li key={`${item.href}-${idx}`}>
                <Link
                  href={item.href}
                  aria-current={isLast ? "page" : undefined}
                  className={
                    isLast
                      ? "font-bold text-ink underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                      : "text-ink-muted hover:text-accent underline-offset-4 hover:underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                  }
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
