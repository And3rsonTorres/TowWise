/**
 * NavBar component renders the semantic site header and primary navigation landmark.
 */
"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import HomeIcon from "./HomeIcon";
import { ThemeSwitcher } from "./ThemeSwitcher";

export default function NavBar() {
  const pathname = usePathname();
  const isHome = pathname === "/";

  return (
    <header className="sticky top-0 z-40 bg-[#0B1120]/95 backdrop-blur-md border-b border-slate-800/90 shadow-lg shadow-black/25">
      <div className="max-w-6xl mx-auto px-4 py-2 flex items-center justify-between gap-4">
        <HomeIcon />

        <div className="flex items-center gap-3 sm:gap-5">
          <nav aria-label="Primary">
            <ul className="flex items-center gap-1 sm:gap-2">
              <li>
                <Link
                  href="/"
                  aria-current={isHome ? "page" : undefined}
                  className={`relative inline-flex items-center px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1120] ${
                    isHome
                      ? "bg-teal-500/15 text-teal-300 border border-teal-500/35"
                      : "text-slate-300 hover:text-white hover:bg-slate-800/80 border border-transparent"
                  }`}
                >
                  <span>Lookup</span>
                  {isHome && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-3 -bottom-[9px] h-[2px] rounded-full bg-teal-400"
                    />
                  )}
                </Link>
              </li>
            </ul>
          </nav>

          <ThemeSwitcher />
        </div>
      </div>
    </header>
  );
}
