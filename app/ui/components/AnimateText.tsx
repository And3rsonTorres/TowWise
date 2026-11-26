"use client";

import React from "react";
import * as motion from "motion/react-client";
import { AnimatedTextProps } from "@/app/lib/Types";

const staggerDelay = 0.16;
const letterStaggerDelay = 0.025;

const createLineAnimation = (text: string, lineIndex: number): JSX.Element => {
  const words = text.split(" ");

  const characterVariants = {
    hidden: { opacity: 0, y: 12 },
    visible: { opacity: 1, y: 0 },
  };

  let charOffset = 0;

  return (
    <div key={lineIndex} className="flex flex-wrap justify-center items-center gap-x-2">
      {words.map((word, wordIndex) => {
        const characters = word.split("");
        const startOffset = charOffset;
        charOffset += characters.length + 1;
        const isBrandWord = word.toLowerCase() === "towwise";
        const isHighlightWord = word.toLowerCase() === "simple";

        return (
          <span key={`${lineIndex}-w-${wordIndex}`} className="inline-flex">
            {characters.map((char, charIndex) => {
              const isTealChar =
                (isBrandWord && charIndex >= 3) || isHighlightWord;

              return (
                <motion.span
                  key={`${lineIndex}-${wordIndex}-${charIndex}`}
                  variants={characterVariants}
                  initial="hidden"
                  animate="visible"
                  transition={{
                    delay: (startOffset + charIndex) * letterStaggerDelay,
                    duration: 0.28,
                  }}
                  className={`inline-block font-extrabold drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)] ${
                    isTealChar ? "text-teal-400" : "text-white"
                  }`}
                >
                  {char}
                </motion.span>
              );
            })}
          </span>
        );
      })}
    </div>
  );
};

const AnimateText: React.FC<AnimatedTextProps> = ({ textLines }) => {
  return (
    <div className="flex flex-col items-center justify-center text-center px-4 mb-6">
      {/* Main animated hero headline */}
      <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-center drop-shadow-lg space-y-1">
        {textLines.map((line, index) => (
          <motion.div
            key={index}
            className="inline-block mx-2"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * staggerDelay, duration: 0.35 }}
          >
            {createLineAnimation(line, index)}
          </motion.div>
        ))}
      </h1>

      {/* Subtitle description */}
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45, duration: 0.4 }}
        className="max-w-2xl text-slate-200 text-sm sm:text-base mt-4 leading-relaxed font-medium drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]"
      >
        Verify factory towing limits, scan door-jamb payload and RPO stickers, simulate WDH hitch leveling, and decode 17-digit VINs — 100% offline.
      </motion.p>

      {/* Core v3 capabilities */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 0.4 }}
        className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mt-4 text-xs font-medium"
      >
        <span className="px-3.5 py-1.5 rounded-full bg-[#0F172A]/90 border border-slate-700/80 shadow-md backdrop-blur-md flex items-center gap-1.5 text-slate-200">
          <span className="text-teal-400 font-bold">80%</span>
          <span>Continuous Safety Margin</span>
        </span>
        <span className="px-3.5 py-1.5 rounded-full bg-[#0F172A]/90 border border-slate-700/80 shadow-md backdrop-blur-md flex items-center gap-1.5 text-slate-200">
          <span className="text-teal-400 font-bold">3-Tier</span>
          <span>Door-Jamb &amp; RPO Scanner</span>
        </span>
        <span className="px-3.5 py-1.5 rounded-full bg-[#0F172A]/90 border border-slate-700/80 shadow-md backdrop-blur-md flex items-center gap-1.5 text-slate-200">
          <span className="text-teal-400 font-bold">WDH</span>
          <span>Hitch Drop &amp; Axle Simulator</span>
        </span>
        <span className="px-3.5 py-1.5 rounded-full bg-[#0F172A]/90 border border-slate-700/80 shadow-md backdrop-blur-md flex items-center gap-1.5 text-slate-200">
          <span className="text-teal-400 font-bold">Offline</span>
          <span>VIN Decoder &amp; PWA</span>
        </span>
      </motion.div>
    </div>
  );
};

export default AnimateText;
