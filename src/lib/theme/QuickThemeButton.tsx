"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { applyThemeClass, readStoredTheme, storeTheme } from "./theme";

/**
 * One-click Light / Dark header toggle.
 * Uses CSS `dark:` visibility toggling so SSR and initial hydration never flash
 * the wrong icon before React mounts.
 */
export function QuickThemeButton() {
  // Dark Obsidian is the stored default, so the first paint already offers light.
  const [isDark, setIsDark] = useState<boolean>(true);

  useEffect(() => {
    const stored = readStoredTheme();
    if (stored === "light") {
      setIsDark(false);
      return;
    }
    if (stored === "dark") {
      setIsDark(true);
      return;
    }
    const osDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    setIsDark(osDark || document.documentElement.classList.contains("dark"));
  }, []);

  const toggle = () => {
    const currentlyDark = document.documentElement.classList.contains("dark");
    const next = currentlyDark ? "light" : "dark";
    applyThemeClass(next);
    storeTheme(next);
    setIsDark(next === "dark");
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius)] border border-transparent text-[var(--muted)] outline-none transition-colors hover:border-[var(--hairline)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
    >
      <Sun className="hidden h-[18px] w-[18px] dark:block" aria-hidden />
      <Moon className="block h-[18px] w-[18px] dark:hidden" aria-hidden />
    </button>
  );
}
