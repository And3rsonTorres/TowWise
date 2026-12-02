/**
 * ThemeSwitcher toggles between Light and Dark schemes.
 * Follows modern-web-guidance `dark-mode-toggle`: toggles against the currently
 * rendered scheme and reverts to "system" when the target matches the OS preference
 * so the user isn't permanently pinned against automatic OS day/night transitions.
 */
"use client";

import { Button, Tooltip } from "@heroui/react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import ThemeIcon from "./ThemeIcon";

export function ThemeSwitcher() {
  const [mounted, setMounted] = useState(false);
  const { resolvedTheme, systemTheme, setTheme } = useTheme();
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const isDark = resolvedTheme === "dark";
  const handleToggle = () => {
    const target = isDark ? "light" : "dark";
    setTheme(target === systemTheme ? "system" : target);
  };

  return (
    <Tooltip content={isDark ? "Switch to light theme" : "Switch to dark theme"} color="foreground">
      <Button
        isIconOnly
        size="sm"
        aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
        radius="full"
        className="text-accent bg-surface-raised/90 hover:bg-surface-raised border border-edge-strong shadow-sm focus-visible:ring-2 focus-visible:ring-teal-500"
        onPress={handleToggle}
      >
        <ThemeIcon dark={isDark} />
      </Button>
    </Tooltip>
  );
}
