/**
 * NavBar component renders the semantic site header and primary navigation landmark.
 */
"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import HomeIcon from "./HomeIcon";
import { ThemeSwitcher } from "./ThemeSwitcher";
import { LanguageSwitcher, useLocale, type MessageKey } from "@/app/lib/i18n";
import { useContactModal } from "./ContactModalProvider";

const NAV_LINKS: { href: string; key: MessageKey }[] = [
  { href: "/", key: "nav.lookup" },
  { href: "/guides", key: "nav.guides" },
];

export default function NavBar() {
  const pathname = usePathname();
  const { t } = useLocale();
  const { openContactModal } = useContactModal();

  return (
    <header className="sticky top-0 z-40 bg-canvas/95 backdrop-blur-md border-b border-edge shadow-sm">
      <div className="max-w-6xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
        <HomeIcon />

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <nav aria-label={t("nav.primaryLabel")}>
            <ul className="flex items-center gap-1 sm:gap-1.5">
              {NAV_LINKS.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
                      className={`inline-flex items-center px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas ${
                        isActive
                          ? "bg-teal-50 dark:bg-teal-950/70 text-accent border border-accent"
                          : "text-ink-muted hover:text-ink hover:bg-surface-raised border border-transparent"
                      }`}
                    >
                      {t(item.key)}
                    </Link>
                  </li>
                );
              })}
              <li>
                <button
                  type="button"
                  onClick={() => openContactModal(null)}
                  className="inline-flex items-center px-3 sm:px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold text-ink-muted hover:text-ink hover:bg-surface-raised border border-transparent transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas cursor-pointer"
                >
                  {t("nav.feedback")}
                </button>
              </li>
            </ul>
          </nav>

          <LanguageSwitcher />
          <ThemeSwitcher />
        </div>
      </div>
    </header>
  );
}
