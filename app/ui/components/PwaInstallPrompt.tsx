"use client";
import React, { useEffect, useState } from "react";
import { Button } from "@heroui/react";
import { useOnlineStatus } from "../primitives/hooks";
import { TowIcon } from "../primitives/TowIcons";
import { useLocale } from "@/app/lib/i18n";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function PwaInstallPrompt() {
  const { t } = useLocale();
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
        <div role="status" aria-live="polite" className="pointer-events-auto flex items-center gap-2 bg-orange-50 dark:bg-orange-950/90 text-orange-700 dark:text-orange-200 border border-orange-500/80 px-3.5 py-2 rounded-full shadow-2xl text-xs font-semibold animate-pulse">
          <TowIcon name="signalOff" size={15} />
          <span>{t("pwa.offline")}</span>
        </div>
      )}
      {deferredPrompt && !dismissed && (
        <div role="region" aria-label={t("pwa.installTitle")} className="pointer-events-auto flex items-center gap-2.5 bg-surface border border-edge-strong px-4 py-2.5 rounded-2xl shadow-2xl text-ink text-xs">
          <TowIcon name="download" size={18} className="text-accent" />
          <div>
            <p className="font-bold text-ink">{t("pwa.installTitle")}</p>
            <p className="text-xs text-ink-subtle">{t("pwa.installSub")}</p>
          </div>
          <Button size="sm" radius="full" color="primary" variant="solid" onPress={handleInstallClick} aria-label={t("pwa.installTitle")} className="rounded-full font-bold text-xs ml-2 h-7 text-white dark:text-slate-950">{t("pwa.install")}</Button>
          <Button isIconOnly size="sm" radius="full" variant="light" color="default" onPress={() => setDismissed(true)} aria-label="Dismiss" className="h-6 w-6 min-w-6 text-ink-subtle hover:text-ink">✕</Button>
        </div>
      )}
    </div>
  );
}
