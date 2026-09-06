import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PROFILE_COOKIE, parseProfile } from "@/features/prep/profile";
import {
  LOCAL_PROGRESS_COOKIE,
  parseLocalProgress,
} from "@/features/stem/desk/localProgress";

const BEATS = [
  { n: "01", title: "Paper first", body: "Screen sets up. Paper thinks." },
  { n: "02", title: "One sitting", body: "Idea, worked, try, check." },
  { n: "03", title: "No account", body: "Guest study, this device." },
] as const;

const SITTING_STEPS = [
  { k: "Idea", t: "value = digit × place" },
  { k: "Worked", t: "4,706 = 4000 + 700 + 6" },
  { k: "Try", t: "On paper. Four tries." },
  { k: "Check", t: "Sealed. One check." },
] as const;

export default async function LandingPage() {
  const jar = await cookies();
  const profile = parseProfile(jar.get(PROFILE_COOKIE)?.value ?? null);
  const progress = parseLocalProgress(
    jar.get(LOCAL_PROGRESS_COOKIE)?.value ?? null,
  );
  const returning = profile !== null && (progress?.lastSlug !== null || (progress?.completed.length ?? 0) > 0);

  if (returning) redirect("/today");

  return (
    <main className="flex flex-1 justify-center px-6 py-12 sm:py-20">
      <div className="w-full max-w-4xl">
        <div className="grid gap-8 md:grid-cols-[1.05fr_0.95fr] md:items-center">
          <section>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
              {returning ? `Welcome back, ${profile.name}` : "Prep · Track A"}
            </p>
            <h1 className="mt-3 text-4xl font-semibold leading-[1.1] tracking-tight text-[var(--ink)] sm:text-5xl">
              A quiet place to actually learn.
            </h1>
            <p className="mt-4 max-w-md text-[16px] leading-relaxed text-[var(--muted)]">
              Start with whole numbers — Sitting 01 rebuilds place value in
              about 8 minutes, all on paper. No streaks, no feed, no account
              required.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/today"
                className="inline-flex min-h-12 items-center justify-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent)] px-7 text-base font-semibold text-[var(--accent-fg)] transition-colors hover:border-[var(--accent-hover)] hover:bg-[var(--accent-hover)] focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none"
              >
                Start
              </Link>
              <Link
                href="/learn/prep-whole-numbers"
                className="inline-flex min-h-12 items-center justify-center px-2 text-[15px] font-medium text-[var(--muted)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none"
              >
                See Sitting 01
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
            aria-label="Sitting 01 preview"
            className="rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-5 sm:p-6"
          >
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
              Sitting 01 · Whole numbers · 8 min
            </p>
            <ol className="mt-4 space-y-0">
              {SITTING_STEPS.map((step, i) => (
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
          Prep — one sitting, on paper. A new chapter, not the old grind.
        </p>
      </div>
    </main>
  );
}
