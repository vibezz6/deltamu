"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { readPins, unpin, type StudyPin } from "@/features/prep/study";

/**
 * /pins — sittings and notes pinned for a quick return (this device only).
 */
export function PinsClient() {
  const [pins, setPins] = useState<StudyPin[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setPins(readPins());
    setReady(true);
  }, []);

  if (!ready) {
    return (
      <div className="max-w-2xl" aria-busy="true">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
          Pins
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--ink)]">
          Pinned
        </h1>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[var(--muted)]">
          Sittings and notes worth coming back to. Stored on this device.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
        Pins
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--ink)]">
        Pinned
      </h1>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[var(--muted)]">
        Sittings and notes worth coming back to. Stored on this device.
      </p>

      {pins.length === 0 ? (
        <div className="mt-10 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6">
          <p className="text-[15px] font-medium text-[var(--ink)]">
            Nothing pinned yet.
          </p>
          <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
            Pin a sitting from its close screen, or a note from the notebook.
          </p>
          <Link
            href="/dashboard"
            className="mt-4 inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-fg)]"
          >
            Start today&rsquo;s sitting
          </Link>
        </div>
      ) : (
        <ul className="mt-10 space-y-3">
          {pins.map((pin) => (
            <li
              key={pin.id}
              className="flex items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-4"
            >
              <div className="min-w-0">
                {pin.kind === "sitting" && pin.slug ? (
                  <Link
                    href={`/learn/${pin.slug}`}
                    className="block truncate text-[15px] font-medium text-[var(--ink)] hover:underline"
                  >
                    {pin.title}
                  </Link>
                ) : (
                  <p className="truncate text-[15px] font-medium text-[var(--ink)]">
                    {pin.title}
                  </p>
                )}
                <p className="mt-1 font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
                  {pin.kind === "sitting" ? "Sitting" : "Note"}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPins(unpin(pin.id))}
              >
                Unpin
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
