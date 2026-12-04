/**
 * ThemeSwitcher toggles between Light and Dark schemes.
 * Follows modern-web-guidance `dark-mode-toggle`: toggles against the currently
 * rendered scheme and reverts to "system" when the target matches the OS preference
 * so the user isn't permanently pinned against automatic OS day/night transitions.
 */
"use client";

import { Button, Tooltip } from "@heroui/react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import ThemeIcon from "./ThemeIcon";
import { useLocale } from "@/app/lib/i18n";

const emptySubscribe = () => () => {};

export function ThemeSwitcher() {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const { resolvedTheme, systemTheme, setTheme } = useTheme();
  const { t } = useLocale();

  if (!mounted) return null;

  const isDark = resolvedTheme === "dark";
  const label = isDark ? t("theme.toLight") : t("theme.toDark");
  const handleToggle = () => {
    const target = isDark ? "light" : "dark";
    setTheme(target === systemTheme ? "system" : target);
  };

  return (
    <Tooltip content={label} color="foreground">
      <Button
        isIconOnly
        size="sm"
        aria-label={label}
        radius="full"
        className="text-accent bg-surface-raised/90 hover:bg-surface-raised border border-edge-strong shadow-sm focus-visible:ring-2 focus-visible:ring-teal-500"
        onPress={handleToggle}
      >
        <ThemeIcon dark={isDark} />
      </Button>
    </Tooltip>
  );
}
