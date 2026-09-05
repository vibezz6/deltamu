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
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
      <span className="text-sm text-[var(--ink)]">Show Legacy archive</span>
      <input
        type="checkbox"
        checked={on}
        onChange={(event) => toggle(event.target.checked)}
        aria-label="Show Legacy archive"
        className="h-5 w-5 shrink-0 accent-[var(--accent)]"
      />
    </label>
  );
}
