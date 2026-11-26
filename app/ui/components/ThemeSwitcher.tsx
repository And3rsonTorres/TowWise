/**
 * ThemeSwitcher component allows the user to switch between light and dark themes.
 */

"use client";

import { Button, Tooltip } from "@heroui/react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import ThemeIcon from "./ThemeIcon";

export function ThemeSwitcher() {
  const [mounted, setMounted] = useState(false);
  const { theme, setTheme } = useTheme();
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const isDark = theme === "dark";

  return (
    <Tooltip content={isDark ? "Switch to light theme" : "Switch to dark theme"} color="foreground">
      <Button
        isIconOnly
        size="sm"
        aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
        radius="full"
        className="text-teal-400 bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/80 shadow-sm focus-visible:ring-2 focus-visible:ring-teal-400"
        onPress={() => setTheme(isDark ? "light" : "dark")}
      >
        <ThemeIcon dark={isDark} />
      </Button>
    </Tooltip>
  );
}
