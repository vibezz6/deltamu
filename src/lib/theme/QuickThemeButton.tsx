"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { applyThemeClass, readStoredTheme, storeTheme } from "./theme";

/**
 * One-click Light / Dark header toggle.
 * Resolves the effective mode on mount (including OS preference when stored as
 * "system") so there is no hydration mismatch on initial SSR render.
 */
export function QuickThemeButton() {
  const [isDark, setIsDark] = useState<boolean | null>(null);

  useEffect(() => {
    const stored = readStoredTheme();
    const dark =
      stored === "dark" ||
      (stored === "system" &&
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
    setIsDark(dark);
  }, []);

  const toggle = () => {
    const next = isDark ? "light" : "dark";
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
      className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius)] border border-transparent text-[var(--muted)] outline-none transition-colors hover:border-[var(--hairline)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
    >
      {isDark === null ? (
        <Sun className="h-[18px] w-[18px] opacity-60" aria-hidden />
      ) : isDark ? (
        <Sun className="h-[18px] w-[18px]" aria-hidden />
      ) : (
        <Moon className="h-[18px] w-[18px]" aria-hidden />
      )}
    </button>
  );
}
