/**
 * Safe JSON-LD structured data injector for SEO routes (BreadcrumbList, FAQPage, Vehicle/WebApplication).
 * Escapes `<` characters as `\u003c` so untrusted strings can never break out of the script element.
 */
import React from "react";

interface JsonLdProps {
  data: Record<string, unknown> | Record<string, unknown>[];
}

export default function JsonLd({ data }: JsonLdProps) {
  const safeJson = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJson }}
    />
  );
}
