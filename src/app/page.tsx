import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-24">
      <div className="w-full max-w-xl">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
          Simplework
        </p>

        <h1 className="mt-6 text-4xl font-semibold leading-tight tracking-tight text-[var(--ink)] sm:text-5xl">
          A quiet place to actually learn math.
        </h1>

        <p className="mt-5 max-w-md text-lg leading-relaxed text-[var(--muted)]">
          One idea at a time, worked to mastery on paper. No streaks, no feed,
          no noise — just focused study and an honest debrief.
        </p>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent)] px-5 text-[15px] font-medium text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] hover:border-[var(--accent-hover)] focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none"
          >
            Get started
          </Link>
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-5 text-[15px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none"
          >
            Sign in
          </Link>
        </div>
      </div>
    </main>
  );
}
