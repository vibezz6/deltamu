"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";

/**
 * Calm in-app error boundary — one honest sentence and a way to try again.
 * No stack traces, no alarm; the digest is logged for debugging. Client
 * component by Next.js contract for error boundaries.
 */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surface the digest for server-log correlation; keep the UI quiet.
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
        Something slipped
      </p>
      <h1 className="mt-4 text-xl font-semibold tracking-tight text-[var(--ink)]">
        This page hit a snag.
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
        Your work is safe. Try again — if it keeps happening, give it a moment
        and come back.
      </p>
      <div className="mt-6 flex justify-center">
        <Button variant="secondary" onClick={reset}>
          Try again
        </Button>
      </div>
    </div>
  );
}
