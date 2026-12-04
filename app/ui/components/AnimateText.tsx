"use client";

import React from "react";
import { AnimatedTextProps } from "@/app/lib/Types";
import { useLocale } from "@/app/lib/i18n";

const staggerDelayMs = 160;
const letterStaggerDelayMs = 25;

const createLineAnimation = (text: string, lineIndex: number): React.ReactElement => {
  const words = text.split(" ");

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
                <span
                  key={`${lineIndex}-${wordIndex}-${charIndex}`}
                  style={{
                    animationDelay: `${(startOffset + charIndex) * letterStaggerDelayMs}ms`,
                  }}
                  className={`tw-hero-char inline-block font-extrabold dark:drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)] ${
                    isTealChar ? "text-accent" : "text-ink"
                  }`}
                >
                  {char}
                </span>
              );
            })}
          </span>
        );
      })}
    </div>
  );
};

const AnimateText: React.FC<AnimatedTextProps> = ({ textLines }) => {
  const { t } = useLocale();
  const pills = [
    { lead: t("hero.pill1.lead"), text: t("hero.pill1.text") },
    { lead: t("hero.pill2.lead"), text: t("hero.pill2.text") },
    { lead: t("hero.pill3.lead"), text: t("hero.pill3.text") },
    { lead: t("hero.pill4.lead"), text: t("hero.pill4.text") },
  ];
  return (
    <div className="flex flex-col items-center justify-center text-center px-4 mb-6">
      {/* Main animated hero headline */}
      <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-center space-y-1">
        {textLines.map((line, index) => (
          <div
            key={`${index}-${line}`}
            style={{ animationDelay: `${index * staggerDelayMs}ms` }}
            className="tw-hero-line inline-block mx-2"
          >
            {createLineAnimation(line, index)}
          </div>
        ))}
      </h1>

      {/* Subtitle description */}
      <p
        style={{ animationDelay: "450ms" }}
        className="tw-hero-fade max-w-2xl text-ink-muted text-sm sm:text-base mt-4 leading-relaxed font-medium"
      >
        {t("hero.subtitle")}
      </p>

      {/* Core v3 capabilities */}
      <div
        style={{ animationDelay: "600ms" }}
        className="tw-hero-fade flex flex-wrap items-center justify-center gap-2 sm:gap-3 mt-4 text-xs font-medium"
      >
        {pills.map((p) => (
          <span
            key={p.lead}
            className="px-3.5 py-1.5 rounded-full bg-surface/90 border border-edge-strong/80 shadow-md backdrop-blur-md flex items-center gap-1.5 text-ink-muted"
          >
            <span className="text-accent font-bold">{p.lead}</span>
            <span>{p.text}</span>
          </span>
        ))}
      </div>
    </div>
  );
};

export default AnimateText;
