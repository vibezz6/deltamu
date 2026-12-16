"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  PALETTE_OPTIONS,
  applyPalette,
  readStoredPalette,
  storePalette,
  type ColorPalette,
} from "./theme";

export function PalettePicker() {
  const [palette, setPalette] = useState<ColorPalette>("sakura");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setPalette(readStoredPalette());
    setMounted(true);
  }, []);

  function choose(next: ColorPalette) {
    setPalette(next);
    applyPalette(next);
    storePalette(next);
  }

  return (
    <div role="radiogroup" aria-label="Color palette" className="grid gap-3 sm:grid-cols-2">
      {PALETTE_OPTIONS.map((option) => {
        const active = mounted && palette === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => choose(option.id)}
            className={cn(
              "flex flex-col items-start gap-2.5 rounded-[var(--radius-lg)] border p-4 text-left outline-none transition-colors focus-visible:shadow-[var(--focus-ring)]",
              active
                ? "border-[var(--accent)] bg-[var(--surface-2)]"
                : "border-[var(--hairline)] bg-[var(--surface)] hover:border-[var(--accent)]",
            )}
          >
            <div className="flex w-full items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="inline-block h-4 w-4 rounded-full border border-black/10 dark:border-white/15"
                  style={{ backgroundColor: option.swatch }}
                  aria-hidden
                />
                <span
                  className="inline-block h-4 w-4 rounded-full border border-black/10 dark:border-white/15"
                  style={{ backgroundColor: option.wash }}
                  aria-hidden
                />
              </div>
              {active ? (
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-fg)]">
                  <Check className="h-3 w-3" aria-hidden />
                </span>
              ) : null}
            </div>
            <div>
              <p className="text-sm font-medium text-[var(--ink)]">{option.label}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--muted)]">
                {option.description}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
