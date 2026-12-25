/**
 * NavBar component renders the semantic site header and primary navigation landmark.
 * Follows modern-web-guidance `navbar`: single semantic <nav> with inline links on
 * wide viewports and a native popover="auto" disclosure on narrow mobile viewports
 * (<=639px) so 390px viewports never horizontally overflow or clip controls.
 */
"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import HomeIcon from "./HomeIcon";
import { ThemeSwitcher } from "./ThemeSwitcher";
import { LanguageSwitcher, useLocale, type MessageKey } from "@/app/lib/i18n";
import { useContactModal } from "./ContactModalProvider";

const NAV_LINKS: { href: string; key: MessageKey }[] = [
  { href: "/", key: "nav.lookup" },
  { href: "/vehicles", key: "nav.vehicles" },
  { href: "/tow-capacity", key: "nav.towFinder" },
  { href: "/compare", key: "nav.compare" },
  { href: "/guides", key: "nav.guides" },
];

export default function NavBar() {
  const pathname = usePathname();
  const { t } = useLocale();
  const { openContactModal } = useContactModal();
  const menuRef = useRef<HTMLUListElement | null>(null);

  useEffect(() => {
    const menu = menuRef.current;
    if (!menu || typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 639px)");

    const syncPopoverMode = () => {
      // Per modern-web-guidance `navbar`, mutate via setAttribute/removeAttribute (not IDL property)
      if (mq.matches) {
        menu.setAttribute("popover", "auto");
      } else {
        menu.removeAttribute("popover");
      }
    };

    syncPopoverMode();
    mq.addEventListener("change", syncPopoverMode);
    return () => mq.removeEventListener("change", syncPopoverMode);
  }, []);

  const closeMobileMenu = () => {
    const menu = menuRef.current as (HTMLUListElement & { hidePopover?: () => void }) | null;
    if (menu && menu.hasAttribute("popover")) {
      try {
        menu.hidePopover?.();
      } catch {
        /* ignore if already closed or unsupported */
      }
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-canvas/95 backdrop-blur-md border-b border-edge shadow-sm">
      <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2 sm:py-2.5 flex items-center justify-between gap-2 sm:gap-3">
        <HomeIcon />

        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          <nav aria-label={t("nav.primaryLabel")} className="flex items-center">
            <button
              type="button"
              {...({ popovertarget: "site-nav-menu", popovertargetaction: "toggle" } as Record<string, string>)}
              aria-controls="site-nav-menu"
              className="tw-nav-menu-btn sm:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-ink bg-surface-raised border border-edge-strong hover:border-accent transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5 shrink-0">
                <path d="M3 6h14M3 10h14M3 14h14" strokeLinecap="round" />
              </svg>
              <span>{t("nav.menu")}</span>
            </button>

            <ul
              ref={menuRef}
              id="site-nav-menu"
              className="tw-nav-popover sm:flex sm:items-center sm:gap-1.5 max-sm:bg-surface max-sm:border max-sm:border-edge-strong max-sm:rounded-2xl max-sm:shadow-xl max-sm:p-2 max-sm:gap-1"
            >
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
                      onClick={closeMobileMenu}
                      className={`inline-flex w-full sm:w-auto items-center px-3.5 py-2 sm:py-1.5 rounded-xl sm:rounded-full text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas ${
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
                  onClick={() => {
                    closeMobileMenu();
                    openContactModal(null);
                  }}
                  className="inline-flex w-full sm:w-auto items-center px-3.5 py-2 sm:py-1.5 rounded-xl sm:rounded-full text-sm font-semibold text-ink-muted hover:text-ink hover:bg-surface-raised border border-transparent transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas cursor-pointer"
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
