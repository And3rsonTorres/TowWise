"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { formatMessage, Locale, MessageKey } from "./messages";

export type { Locale, MessageKey };

const STORAGE_KEY = "towwise-lang";
const LOCALE_EVENT = "towwise-locale-change";
let memoryLocale: Locale | null = null;

interface LocaleContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: "en",
  setLocale: () => {},
  toggleLocale: () => {},
  t: (key, vars) => formatMessage("en", key, vars),
});

function detectInitialLocale(): Locale {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "en" || stored === "es") return stored;
  } catch {
    /* ignore storage restrictions */
  }
  if (memoryLocale) return memoryLocale;
  return typeof navigator !== "undefined" && navigator.language?.toLowerCase().startsWith("es") ? "es" : "en";
}

function getClientLocale(): Locale {
  return typeof window === "undefined" ? "en" : detectInitialLocale();
}

function subscribeLocale(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) onStoreChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(LOCALE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(LOCALE_EVENT, onStoreChange);
  };
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const locale = useSyncExternalStore(subscribeLocale, getClientLocale, () => "en" as Locale);

  useEffect(() => {
    document.documentElement.lang = locale;
    if (window.location.pathname === "/") {
      document.title = formatMessage(locale, "nav.pageTitle");
    }
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    memoryLocale = next;
    if (typeof document !== "undefined") {
      document.documentElement.lang = next;
      if (typeof window !== "undefined" && window.location.pathname === "/") {
        document.title = formatMessage(next, "nav.pageTitle");
      }
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore storage restrictions */
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(LOCALE_EVENT));
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === "en" ? "es" : "en");
  }, [locale, setLocale]);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale,
      toggleLocale,
      t: (key, vars) => formatMessage(locale, key, vars),
    }),
    [locale, setLocale, toggleLocale]
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export const useLocale = () => useContext(LocaleContext);

/** Compact zero-dependency EN | ES switcher pill for NavBar (synced with /guides videos). */
export function LanguageSwitcher() {
  const { locale, setLocale, t } = useLocale();
  return (
    <div
      role="group"
      aria-label={t("nav.switchLang")}
      className="inline-flex items-center p-0.5 rounded-full bg-surface-raised/90 border border-edge-strong shadow-sm text-[11px] font-bold"
    >
      {(["en", "es"] as const).map((code) => (
        <button
          key={code}
          type="button"
          aria-pressed={locale === code}
          onClick={() => setLocale(code)}
          className={`px-2 py-1 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
            locale === code ? "bg-teal-500 text-slate-950 shadow-sm" : "text-ink-muted hover:text-ink"
          }`}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
