"use client";

import type { SittingOutlineData } from "./outline";

/**
 * SittingOutline — orientation before the desk. Goal, Why, three preview beats
 * (title + takeaway). No Try solutions, no Check choices, no answers. The desk
 * queue below stays the only Idea -> Worked -> Try -> Check rail.
 */
export function SittingOutline({ outline }: { outline: SittingOutlineData }) {
  return (
    <section
      aria-labelledby="sitting-outline-heading"
      data-testid="outline"
      className="rounded-[var(--radius-lg)] border border-[var(--hairline)] border-t-2 border-t-[var(--accent)] bg-[var(--surface)] p-5 sm:p-6"
    >
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
        Sitting {outline.n} · Orientation
      </p>
      <h2
        id="sitting-outline-heading"
        className="mt-2 text-xl font-semibold tracking-tight text-[var(--ink)]"
      >
        {outline.title}
      </h2>

      <div className="mt-4 space-y-3">
        <div>
          <h3 className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
            Goal
          </h3>
          <p className="mt-1 text-[15px] leading-relaxed text-[var(--ink)]">{outline.goal}</p>
        </div>
        <div>
          <h3 className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
            Why it matters
          </h3>
          <p className="mt-1 text-[15px] leading-relaxed text-[var(--ink)]">{outline.why}</p>
        </div>
      </div>

      <ol className="mt-4 list-none space-y-0 p-0">
        {outline.beats.map((beat, i) => (
          <li key={beat.title} className="border-t border-[var(--hairline)] py-3 last:border-b">
            <p className="text-sm font-semibold text-[var(--ink)]">
              <span className="mr-2 font-mono text-[12px] tabular-nums text-[var(--muted)]" aria-hidden>
                {i + 1}
              </span>
              {beat.title}
            </p>
            <p className="mt-0.5 pl-7 font-mono text-[13px] text-[var(--muted)]">{beat.takeaway}</p>
          </li>
        ))}
      </ol>

      <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
        Read this, get paper out, then open the Idea below. The check stays sealed
        until your paper try.
      </p>
      <a
        href="#desk"
        data-testid="outline-proceed"
        className="desk-print-hide mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent)] px-6 text-base font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:shadow-[var(--focus-ring)] sm:w-auto"
      >
        Open the Idea
      </a>
    </section>
  );
}
