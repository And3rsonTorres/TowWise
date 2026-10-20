"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import * as motion from "motion/react-client";

const HomeIcon: React.FC = () => {
  return (
    <Link href="/" className="group flex items-center gap-3 select-none outline-none">
      <motion.div
        initial={{ opacity: 0, scale: 0.85, rotate: -6 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden border-2 border-amber-400/80 shadow-md shadow-black/40 group-hover:border-amber-300 group-hover:scale-105 transition-all duration-300"
      >
        <Image
          src="/icons/icon-192x192.png"
          alt="TowWise Vintage Adventure Logo"
          width={44}
          height={44}
          priority
          className="object-cover w-full h-full"
        />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: -12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6, delay: 0.15, ease: "easeOut" }}
        className="flex flex-col text-left"
      >
        <span className="text-2xl sm:text-3xl font-extrabold tracking-wide text-[#FDF3E3] font-serif group-hover:text-amber-200 transition-colors drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)] leading-none">
          Tow<span className="text-amber-400">Wise</span>
        </span>
        <span className="text-[9px] uppercase tracking-widest font-semibold text-amber-300/80 group-hover:text-amber-200/90 transition-colors mt-0.5">
          Adventure & Tow Advisor
        </span>
      </motion.div>
    </Link>
  );
};

export default HomeIcon;
