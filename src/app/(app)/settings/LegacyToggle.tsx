"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LEGACY_COOKIE } from "@/features/prep/gate";

/**
 * Legacy archive visibility toggle. Writes the opt-in cookie and refreshes
 * so the server-rendered catalog opens or closes. Default off (hidden).
 */
export function LegacyToggle({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial);
  const router = useRouter();

  function toggle(next: boolean) {
    setOn(next);
    try {
      document.cookie = `${LEGACY_COOKIE}=${next ? "1" : "0"}; Path=/; Max-Age=31536000; SameSite=Lax`;
    } catch {
      /* private mode */
    }
    router.refresh();
  }

  return (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <span className="text-sm text-[var(--ink)]">Show Legacy archive</span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label="Show Legacy archive"
        onClick={() => toggle(!on)}
        className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-end rounded-[var(--radius)]"
      >
        <span
          aria-hidden="true"
          className={
            on
              ? "inline-flex h-6 w-11 items-center rounded-full border border-[var(--accent)] bg-[var(--accent)] p-0.5 transition-colors duration-150 ease-out"
              : "inline-flex h-6 w-11 items-center rounded-full border border-[var(--hairline)] bg-[var(--surface)] p-0.5 transition-colors duration-150 ease-out"
          }
        >
          <span
            className={
              on
                ? "block h-4 w-4 translate-x-5 rounded-full bg-[var(--accent-fg)] transition-transform duration-150 ease-out"
                : "block h-4 w-4 translate-x-0 rounded-full bg-[var(--muted)] transition-transform duration-150 ease-out"
            }
          />
        </span>
      </button>
    </div>
  );
}
