"use client";

import { useEffect, useState } from "react";
import { isPinnedSitting, pinSitting } from "@/features/prep/study";

/** Quiet pin toggle for the sitting close screen (this device only). */
export function PinSittingButton({ slug, title }: { slug: string; title: string }) {
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    setPinned(isPinnedSitting(slug));
  }, [slug]);

  if (pinned) {
    return (
      <p className="text-sm text-[var(--muted)]" aria-live="polite">
        Pinned — find it under Pins.
      </p>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        pinSitting(slug, title);
        setPinned(true);
      }}
      className="inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:shadow-[var(--focus-ring)]"
    >
      Pin this sitting
    </button>
  );
}
