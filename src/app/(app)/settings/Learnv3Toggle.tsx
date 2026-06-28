"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

/**
 * Toggle for the `learnv3` lesson-player flag. Writes the exact same
 * `localStorage.learnv3` key that {@link useLearnv3} reads, so flipping it here
 * changes how the deep-work player renders on the next lesson load (the 5-movement
 * spine instead of the 7-node stage rail). Off by default; SSR-safe (renders off
 * until mounted, then reconciles).
 */
export function Learnv3Toggle() {
  const [on, setOn] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    try {
      setOn(window.localStorage.getItem("learnv3") === "1");
    } catch {
      setOn(false);
    }
    setMounted(true);
  }, []);

  function toggle() {
    const next = !on;
    setOn(next);
    try {
      if (next) window.localStorage.setItem("learnv3", "1");
      else window.localStorage.removeItem("learnv3");
    } catch {
      // Storage blocked (private mode) — the choice just won't stick.
    }
  }

  const active = mounted && on;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      aria-label="Use the new lesson layout (learnv3)"
      onClick={toggle}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border outline-none transition-colors focus-visible:shadow-[var(--focus-ring)]",
        active
          ? "border-[var(--accent)] bg-[var(--accent)]"
          : "border-[var(--hairline)] bg-[var(--bg)]",
      )}
    >
      <span
        className={cn(
          "inline-block h-4 w-4 transform rounded-full bg-[var(--surface)] shadow-sm transition-transform",
          active ? "translate-x-6" : "translate-x-1",
        )}
      />
    </button>
  );
}
