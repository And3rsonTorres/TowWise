"use client";

import React from "react";
import { AnimatedTextProps } from "@/app/lib/Types";
import { useLocale } from "@/app/lib/i18n";

const AnimateText: React.FC<AnimatedTextProps> = () => {
  const { t } = useLocale();
  return (
    <header className="flex flex-col items-center justify-center text-center px-4 mb-5">
      <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-ink leading-tight max-w-3xl">
        {t("hero.headlinePre")}{" "}
        <span className="text-accent">{t("hero.headlineAccent")}</span>
      </h1>
      <p className="max-w-3xl text-balance text-ink-muted text-sm sm:text-base mt-2 leading-relaxed font-medium">
        {t("hero.subtitle")}
      </p>
    </header>
  );
};

export default AnimateText;
