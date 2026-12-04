"use client";

import { useEffect, useState, useSyncExternalStore, RefObject, KeyboardEvent } from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia(REDUCED_MOTION_QUERY);
  mq.addEventListener("change", onStoreChange);
  return () => mq.removeEventListener("change", onStoreChange);
}

function getReducedMotionSnapshot(): boolean {
  return typeof window !== "undefined" ? window.matchMedia(REDUCED_MOTION_QUERY).matches : false;
}

export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribeReducedMotion, getReducedMotionSnapshot, () => false);
}

export function usePlayableMotion() {
  const reducedMotion = usePrefersReducedMotion();
  const [manualPlaying, setManualPlaying] = useState<boolean | null>(null);
  const isPlaying = manualPlaying ?? !reducedMotion;
  return {
    reducedMotion,
    isPlaying,
    setIsPlaying: (next: boolean | ((p: boolean) => boolean)) =>
      setManualPlaying((prev) => (typeof next === "function" ? next(prev ?? !reducedMotion) : next)),
    togglePlay: () => setManualPlaying((prev) => !(prev ?? !reducedMotion)),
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

function subscribeOnline(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("online", onStoreChange);
  window.addEventListener("offline", onStoreChange);
  return () => {
    window.removeEventListener("online", onStoreChange);
    window.removeEventListener("offline", onStoreChange);
  };
}

export function useOnlineStatus(): boolean {
  return useSyncExternalStore(
    subscribeOnline,
    () => (typeof navigator !== "undefined" ? navigator.onLine : true),
    () => true
  );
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
