/**
 * Renders a floating "Scroll to Top" button once the user scrolls past the header/lookup fold.
 * Uses semantic theme tokens, bespoke TowIcons, passive scroll observation, and respects
 * prefers-reduced-motion for both scroll behavior and entry/hover motion.
 */
"use client";

import React, { useSyncExternalStore } from "react";
import { Button, Tooltip } from "@heroui/react";
import { TowIcon } from "../primitives/TowIcons";
import { usePrefersReducedMotion } from "../primitives/hooks";
import { useLocale } from "@/app/lib/i18n";

const SCROLL_THRESHOLD_PX = 240;

function subscribeScroll(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("scroll", onStoreChange, { passive: true });
  return () => window.removeEventListener("scroll", onStoreChange);
}

function getScrolledPastThreshold(): boolean {
  return typeof window !== "undefined" ? window.scrollY >= SCROLL_THRESHOLD_PX : false;
}

export default function Up() {
  const { t } = useLocale();
  const reducedMotion = usePrefersReducedMotion();
  const visible = useSyncExternalStore(subscribeScroll, getScrolledPastThreshold, () => false);

  if (!visible) return null;

  const scrollUp = () => {
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  };

  return (
    <div className="tw-scroll-top no-print fixed bottom-5 right-5 z-30">
      <Tooltip content={t("nav.scrollTop")} color="foreground" placement="left">
        <Button
          isIconOnly
          aria-label={t("nav.scrollTop")}
          onPress={scrollUp}
          radius="full"
          className="h-11 w-11 min-w-11 rounded-full bg-surface/95 backdrop-blur-md text-accent border border-edge-strong hover:border-accent hover:bg-surface-raised shadow-md transition-colors motion-safe:hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
        >
          <TowIcon name="arrowUp" size={20} />
        </Button>
      </Tooltip>
    </div>
  );
}
