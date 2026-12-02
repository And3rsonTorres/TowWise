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

const NAV_LINKS: { href: string; key: MessageKey }[] = [
  { href: "/", key: "nav.lookup" },
  { href: "/guides", key: "nav.guides" },
];

export default function NavBar() {
  const pathname = usePathname();
  const { t } = useLocale();

  return (
    <header className="sticky top-0 z-40 bg-canvas/90 backdrop-blur-md border-b border-edge shadow-md shadow-black/10 dark:shadow-black/30">
      <div className="max-w-6xl mx-auto px-4 py-2 flex items-center justify-between gap-4">
        <HomeIcon />

        <div className="flex items-center gap-2 sm:gap-3">
          <nav aria-label={t("nav.primaryLabel")}>
            <ul className="flex items-center gap-1 sm:gap-2">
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
                      className={`relative inline-flex items-center px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas ${
                        isActive
                          ? "bg-teal-500/15 text-accent border border-teal-500/40"
                          : "text-ink-muted hover:text-ink hover:bg-surface-raised/80 border border-transparent"
                      }`}
                    >
                      <span>{t(item.key)}</span>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-3 -bottom-[9px] h-[2px] rounded-full bg-teal-500 dark:bg-teal-400"
                        />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <LanguageSwitcher />
          <ThemeSwitcher />
        </div>
      </div>
    </header>
  );
}
