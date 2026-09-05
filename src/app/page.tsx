import Link from "next/link";

const BEATS = [
  { n: "01", title: "Paper first", body: "Screen sets up. Paper thinks." },
  { n: "02", title: "One problem", body: "Idea, worked, try, check." },
  { n: "03", title: "No account", body: "Guest study, this device." },
] as const;

const PREVIEW_STEPS = [
  { k: "Idea", t: "dollars = stop_pts × $/pt" },
  { k: "Worked", t: "32.50 × $0.20 = $6.50" },
  { k: "Try", t: "On paper. One attempt." },
  { k: "Check", t: "One check. Still shaky?" },
] as const;

export default function LandingPage() {
  return (
    <main className="flex flex-1 justify-center px-6 py-12 sm:py-20">
      <div className="w-full max-w-4xl">
        <div className="grid gap-8 md:grid-cols-[1.05fr_0.95fr] md:items-center">
          <section>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
              Simplework — study desk
            </p>
            <h1 className="mt-3 text-4xl font-semibold leading-[1.1] tracking-tight text-[var(--ink)] sm:text-5xl">
              A quiet place to actually learn.
            </h1>
            <p className="mt-4 max-w-md text-[16px] leading-relaxed text-[var(--muted)]">
              One problem at a time, worked on paper. No streaks, no feed, no
              account required.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/dashboard"
                className="inline-flex min-h-12 items-center justify-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent)] px-7 text-base font-semibold text-[var(--accent-fg)] transition-colors hover:border-[var(--accent-hover)] hover:bg-[var(--accent-hover)] focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none"
              >
                Start
              </Link>
              <Link
                href="/learn"
                className="inline-flex min-h-12 items-center justify-center px-2 text-[15px] font-medium text-[var(--muted)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none"
              >
                Browse lessons
              </Link>
            </div>
            <p className="mt-4 text-sm text-[var(--muted)]">
              Have an account?{" "}
              <Link
                href="/login"
                className="underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:text-[var(--ink)]"
              >
                Sign in
              </Link>
            </p>
          </section>

          <aside
            aria-label="A sitting preview"
            className="rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-5 sm:p-6"
          >
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
              A sitting · 8 min
            </p>
            <ol className="mt-4 space-y-0">
              {PREVIEW_STEPS.map((step, i) => (
                <li
                  key={step.k}
                  className="flex items-baseline gap-4 border-t border-[var(--hairline)] py-3 last:border-b"
                >
                  <span className="w-5 shrink-0 font-mono text-[12px] tabular-nums text-[var(--muted)]">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--ink)]">
                      {step.k}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[13px] text-[var(--muted)]">
                      {step.t}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
              That&rsquo;s the sitting. Misses wait in Review.
            </p>
          </aside>
        </div>

        <ul className="mt-10 grid gap-px overflow-hidden rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--hairline)] sm:grid-cols-3">
          {BEATS.map((beat) => (
            <li key={beat.n} className="bg-[var(--surface)] p-4 sm:p-5">
              <p className="font-mono text-[11px] tabular-nums text-[var(--accent)]">
                {beat.n}
              </p>
              <p className="mt-1.5 text-[15px] font-semibold text-[var(--ink)]">
                {beat.title}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                {beat.body}
              </p>
            </li>
          ))}
        </ul>

        <p className="mt-10 text-center text-[13px] text-[var(--muted)]">
          Simplework — one sitting, on paper. Ink &amp; paper, nothing else.
        </p>
      </div>
    </main>
  );
}
