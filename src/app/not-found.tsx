import Link from "next/link";

/** Branded 404 — one calm sentence and a way back, in the app's voice. */
export default function NotFound() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-24">
      <div className="w-full max-w-md text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
          404
        </p>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[var(--ink)]">
          That page isn&rsquo;t here.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
          The link may be old, or the lesson may have moved.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link
            href="/learn"
            className="inline-flex min-h-10 items-center justify-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-fg)] transition-colors hover:border-[var(--accent-hover)] hover:bg-[var(--accent-hover)] focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none"
          >
            Go to lessons
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-10 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none"
          >
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
