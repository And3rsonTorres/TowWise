"use client";

import { useEffect, useState, RefObject, KeyboardEvent } from "react";

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

export function usePlayableMotion() {
  const reducedMotion = usePrefersReducedMotion();
  const [isPlaying, setIsPlaying] = useState(true);
  useEffect(() => {
    if (reducedMotion) setIsPlaying(false);
  }, [reducedMotion]);
  return {
    reducedMotion,
    isPlaying,
    setIsPlaying,
    togglePlay: () => setIsPlaying((p) => !p),
  };
}

export function useAutoCycle(length: number, intervalMs: number) {
  const { reducedMotion, isPlaying, setIsPlaying, togglePlay } = usePlayableMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!isPlaying || reducedMotion || length <= 1) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % length), intervalMs);
    return () => window.clearInterval(id);
  }, [isPlaying, reducedMotion, length, intervalMs]);

  return {
    index,
    isPlaying,
    togglePlay,
    select: (i: number) => {
      setIndex(i);
      setIsPlaying(false);
    },
  };
}

export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    if (typeof window === "undefined") return;
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  return online;
}

/** Safari fallback for native <dialog closedby="any"> (modern-web-guidance: dialog) */
export function useDialogLightDismiss(ref: RefObject<HTMLDialogElement | null>) {
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || typeof window === "undefined" || "closedBy" in HTMLDialogElement.prototype) return;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
      pressedOutside = false;
    };
    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, [ref]);
}

export const isImeEnter = (e: KeyboardEvent) =>
  e.key === "Enter" && !e.nativeEvent.isComposing && e.keyCode !== 229;

export const formatWeight = (lbs: number, unit: "lbs" | "kg" = "lbs") =>
  unit === "kg"
    ? `${Math.round(lbs * 0.453592).toLocaleString()} kg`
    : `${lbs.toLocaleString()} lbs`;
