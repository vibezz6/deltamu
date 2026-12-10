"use client";

import { useEffect, useRef, useState } from "react";
import {
  markClosed,
  OPEN_STEPS,
  readRitual,
  toggleOpenStep,
} from "@/features/prep/ritual";

/**
 * Open-the-hour panel on Today. Sitting 10 as a mechanical checklist:
 * three open steps, optional elapsed clock while the hour runs, close
 * ritual after Done. Quiet — no streaks, no alarms.
 */
export function RitualPanel({ href, sittingLabel }: { href: string; sittingLabel?: string }) {
  const [state, setState] = useState(() => readRitual(null));
  const [ready, setReady] = useState(false);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef<number | null>(null);

  useEffect(() => {
    setState(readRitual(window.localStorage));
    setReady(true);
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      if (startedAt.current !== null) {
        setElapsed(Math.floor((Date.now() - startedAt.current) / 1000));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  if (!ready) return null;

  const allOpen = state.open.every(Boolean);
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  return (
    <section
      aria-labelledby="ritual-heading"
      data-testid="commitment"
      className="mt-10 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-5"
    >
      <h2 id="ritual-heading" className="prep-title">
        Open the hour
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
        {sittingLabel ? (
          <>Target: {sittingLabel}. </>
        ) : null}
        Sitting 10&rsquo;s open, in three taps. Paper, pen, water on the table — then open the sitting.
      </p>
      <ol className="mt-4 list-none space-y-0 p-0">
        {OPEN_STEPS.map((step, i) => (
          <li key={step.label} className="border-t border-[var(--hairline)] last:border-b">
            <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-[var(--radius)] py-2 text-sm text-[var(--ink)]">
              <span className="w-5 shrink-0 font-mono text-[12px] tabular-nums text-[var(--accent)]" aria-hidden>
                {i + 1}
              </span>
              <input
                type="checkbox"
                checked={state.open[i]}
                onChange={() =>
                  setState((current) => toggleOpenStep(current, i as 0 | 1 | 2, window.localStorage))
                }
                className="h-5 w-5 shrink-0 accent-[var(--accent)]"
              />
              {step.label}
            </label>
          </li>
        ))}
      </ol>

      {running ? (
        <p className="mt-4 font-mono text-sm tabular-nums text-[var(--muted)]" aria-live="off">
          {mm}:{ss} elapsed · quiet is the point
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <a
          href={href}
          data-testid="commitment-start"
          aria-label={sittingLabel ? `Open ${sittingLabel} — orientation first, then paper` : "Open the sitting — orientation first, then paper"}
          className="inline-flex min-h-12 items-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent)] px-6 text-base font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:shadow-[var(--focus-ring)]"
        >
          Start the sitting
        </a>
        {running ? (
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setState((current) => markClosed(current, window.localStorage));
            }}
            className="text-sm text-[var(--muted)] underline underline-offset-4 hover:text-[var(--ink)]"
          >
            Close the hour
          </button>
        ) : (
          <button
            type="button"
            disabled={!allOpen}
            onClick={() => {
              startedAt.current = Date.now();
              setElapsed(0);
              setRunning(true);
            }}
            className="text-sm text-[var(--muted)] underline underline-offset-4 hover:text-[var(--ink)] disabled:cursor-not-allowed disabled:text-[var(--disabled-fg)]"
          >
            {allOpen ? "Start the clock (quiet)" : "Check the three first"}
          </button>
        )}
      </div>

      {state.closed ? (
        <p className="mt-4 text-sm text-[var(--muted)]" aria-live="polite">
          Hour closed — pack the materials so tomorrow starts clean.
        </p>
      ) : null}
    </section>
  );
}
