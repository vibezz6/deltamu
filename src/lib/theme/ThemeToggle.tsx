"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  applyThemeClass,
  readStoredTheme,
  storeTheme,
  THEME_OPTIONS,
  type Theme,
} from "@/lib/theme/theme";

const META: Record<Theme, { label: string; Icon: typeof Sun }> = {
  light: { label: "Light", Icon: Sun },
  system: { label: "System", Icon: Monitor },
  dark: { label: "Dark", Icon: Moon },
};

/**
 * A three-way theme control (light / system / dark) wired to the shared theme
 * primitives. Clicking a choice applies the class to `<html>` immediately and
 * persists it, so the change is instant and survives reloads — the layout's
 * pre-paint boot script then re-applies the same choice before first paint, so
 * there is never a light→dark flash.
 *
 * Renders no selection until mounted, so the server markup is stable. The
 * stored choice (dark, when nothing is saved) is reconciled on mount.
 */
export function ThemeToggle({ variant = "segmented" }: { variant?: "segmented" | "compact" }) {
  const [theme, setTheme] = useState<Theme>("dark");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setTheme(readStoredTheme());
    setMounted(true);
  }, []);

  function choose(next: Theme) {
    setTheme(next);
    applyThemeClass(next);
    storeTheme(next);
  }

  if (variant === "compact") {
    const resolved =
      theme === "system"
        ? typeof window !== "undefined" &&
            window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
        : theme;
    const next: Theme = resolved === "light" ? "dark" : "light";
    const NextIcon = next === "light" ? Sun : Moon;
    return (
      <button
        type="button"
        aria-label={`Switch to ${next} theme`}
        title={`Switch to ${next} theme`}
        onClick={() => choose(next)}
        className="inline-flex min-h-11 w-11 shrink-0 items-center justify-center border border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
      >
        <NextIcon className="h-4 w-4" aria-hidden />
      </button>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className="inline-flex w-full max-w-sm border border-[var(--hairline)] bg-[var(--surface)] p-1"
    >
      {THEME_OPTIONS.map((option) => {
        const { label, Icon } = META[option];
        const active = mounted && theme === option;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => choose(option)}
            className={cn(
              "inline-flex min-h-10 flex-1 items-center justify-center gap-2 border px-3 py-2 text-[13px] font-medium outline-none transition-colors",
              "focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]",
              active
                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]",
            )}
          >
            <Icon className="h-4 w-4" aria-hidden />
            {label}
          </button>
        );
      })}
    </div>
  );
}
