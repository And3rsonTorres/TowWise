"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { useLocale } from "@/app/lib/i18n";

const HomeIcon: React.FC = () => {
  const { t } = useLocale();
  return (
    <Link
      href="/"
      className="group flex items-center gap-2 sm:gap-3 select-none rounded-xl px-1 sm:px-1.5 py-1 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
    >
      <div className="relative w-8 h-8 sm:w-11 sm:h-11 rounded-xl overflow-hidden border border-edge-strong shadow-md shadow-black/20 dark:shadow-black/40 group-hover:border-teal-500/70 transition-colors duration-200 shrink-0">
        <Image
          src="/icons/icon-192x192.png"
          alt="TowWise Logo"
          width={44}
          height={44}
          priority
          className="object-cover w-full h-full"
        />
      </div>

      <div className="flex flex-col text-left">
        <span className="text-lg sm:text-2xl font-extrabold tracking-tight text-ink leading-none">
          Tow<span className="text-accent">Wise</span>
        </span>
        <span className="hidden sm:block text-[10px] uppercase tracking-[0.14em] font-semibold text-ink-subtle group-hover:text-accent transition-colors mt-1 leading-none">
          {t("nav.tagline")}
        </span>
      </div>
    </Link>
  );
};

export default HomeIcon;
