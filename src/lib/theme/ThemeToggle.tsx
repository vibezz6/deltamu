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

export function ThemeToggle({ variant = "segmented" }: { variant?: "segmented" | "compact" }) {
  const [theme, setTheme] = useState<Theme>("light");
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
        className="inline-flex min-h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink)] outline-none hover:border-[var(--accent)] focus-visible:shadow-[var(--focus-ring)]"
      >
        <NextIcon className="h-4 w-4" aria-hidden />
      </button>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className="inline-flex w-full max-w-sm rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface-2)] p-1"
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
              "inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-[var(--radius)] border px-3 py-2 text-[13px] font-medium outline-none transition-colors",
              "focus-visible:shadow-[var(--focus-ring)]",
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
