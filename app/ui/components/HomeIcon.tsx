"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";

const HomeIcon: React.FC = () => {
  return (
    <Link
      href="/"
      className="group flex items-center gap-3 select-none rounded-xl px-1.5 py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1120]"
    >
      <div className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden border border-slate-700/80 shadow-md shadow-black/40 group-hover:border-teal-400/70 transition-colors duration-200">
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
        <span className="text-xl sm:text-2xl font-extrabold tracking-tight text-white leading-none">
          Tow<span className="text-teal-400">Wise</span>
        </span>
        <span className="text-[10px] uppercase tracking-[0.14em] font-semibold text-slate-400 group-hover:text-teal-300 transition-colors mt-1 leading-none">
          Towing Telemetry
        </span>
      </div>
    </Link>
  );
};

export default HomeIcon;
