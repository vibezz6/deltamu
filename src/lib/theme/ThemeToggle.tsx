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
 * Renders "system" as the visual default until mounted, so the server markup is
 * stable; the stored choice is reconciled on mount (no `prefers-color-scheme`
 * round-trip needed because "system" simply wears no class).
 */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("system");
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

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className="inline-flex w-full max-w-sm rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-1"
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
              "inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-[calc(var(--radius)-1px)] border px-3 py-2 text-[13px] font-medium outline-none transition-colors",
              "focus-visible:shadow-[var(--focus-ring)]",
              active
                ? "border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink)]"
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
