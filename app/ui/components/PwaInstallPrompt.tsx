"use client";
import React, { useEffect, useState } from "react";
import { Button } from "@heroui/react";
import { useOnlineStatus } from "../primitives/hooks";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const isOffline = !useOnlineStatus();

  useEffect(() => {
    if (typeof window === "undefined") return;
    navigator.serviceWorker?.register("/sw.js").catch((err) => console.warn("TowWise Service Worker registration failed:", err));
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferredPrompt(null);
      setDismissed(true);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    const ev = deferredPrompt;
    setDeferredPrompt(null);
    try {
      await ev.prompt();
      if ((await ev.userChoice).outcome === "dismissed") setDismissed(true);
    } catch {}
  };

  if (dismissed && !isOffline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex flex-col gap-2 pointer-events-none">
      {isOffline && (
        <div role="status" aria-live="polite" className="pointer-events-auto flex items-center gap-2 bg-orange-950/90 text-orange-200 border border-orange-500/80 px-3.5 py-2 rounded-xl shadow-2xl backdrop-blur-md text-xs font-semibold animate-pulse">
          <span className="text-base" aria-hidden="true">⚡</span>
          <span>100% Offline Mode Active (Field Ready)</span>
        </div>
      )}
      {deferredPrompt && !dismissed && (
        <div role="region" aria-label="App installation prompt" className="pointer-events-auto flex items-center gap-2 bg-slate-900/95 border border-slate-700/80 px-4 py-2.5 rounded-2xl shadow-2xl backdrop-blur-md text-white text-xs">
          <span className="text-xl" aria-hidden="true">📲</span>
          <div>
            <p className="font-bold text-slate-100">Install TowWise App</p>
            <p className="text-[10px] text-slate-400">Use 100% offline at boat ramps &amp; campsites</p>
          </div>
          <Button size="sm" color="primary" variant="solid" onPress={handleInstallClick} aria-label="Install TowWise web app" className="font-bold text-xs ml-2 h-7">Install</Button>
          <Button isIconOnly size="sm" variant="light" color="default" onPress={() => setDismissed(true)} aria-label="Dismiss installation prompt" className="h-6 w-6 min-w-6 text-slate-400 hover:text-white">✕</Button>
        </div>
      )}
    </div>
  );
}
