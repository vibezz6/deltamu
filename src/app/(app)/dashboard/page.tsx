import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { demoDashboardStats } from "@/features/dashboard/demo";
import { resolveLocalContinue } from "@/features/dashboard/resolveContinue";
import { getDashboardStats, getNextFocus } from "@/features/dashboard/queries";
import {
  continueVerb,
  formatDuration,
  studyStreakLabel,
} from "@/features/dashboard/stats";
import type { DashboardStats } from "@/features/dashboard/types";
import { getPlayableLessons } from "@/features/stem/catalog";
import {
  LOCAL_PROGRESS_COOKIE,
  parseLocalProgress,
} from "@/features/stem/desk/localProgress";
import {
  dueLocalReviews,
  LOCAL_REVIEW_COOKIE,
  parseLocalReview,
} from "@/features/stem/desk/localReview";

export const metadata: Metadata = {
  title: "Continue",
};

async function localDueCount(preview: boolean): Promise<number> {
  if (!preview) return 0;
  const jar = await cookies();
  const queue = parseLocalReview(jar.get(LOCAL_REVIEW_COOKIE)?.value ?? null);
  return queue ? dueLocalReviews(queue).length : 0;
}

async function overlayLocalProgress(stats: DashboardStats): Promise<DashboardStats> {
  if (!stats.preview) return stats;
  const jar = await cookies();
  const local = parseLocalProgress(jar.get(LOCAL_PROGRESS_COOKIE)?.value ?? null);
  if (!local || (!local.lastSlug && local.completed.length === 0)) return stats;
  const playable = getPlayableLessons().map((lesson) => ({
    slug: lesson.slug,
    title: lesson.title,
  }));
  return {
    ...stats,
    continue: resolveLocalContinue(playable, local),
    lessonsCompleted: local.completed.length,
  };
}

/**
 * /dashboard — the Continue home.
 *
 * One job: get the learner onto a problem (or due review) in one click.
 * Stats stay as a quiet footer. Calibration is not on this path.
 * Unsigned traffic uses the demo numbers, then overlays this-device progress
 * from the `simplework_progress` cookie so Continue stays honest.
 */
export default async function DashboardPage() {
  const [live, nextFocus] = await Promise.all([getDashboardStats(), getNextFocus()]);
  const stats = await overlayLocalProgress(live ?? demoDashboardStats());
  const dueCount = nextFocus?.dueCount ?? (await localDueCount(stats.preview));

  return (
    <div className="mx-auto max-w-xl pt-6">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
        Today
      </p>
      <div className="mt-3 flex items-start justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)]">
          Continue
        </h1>
        {stats.preview ? <PreviewBadge /> : null}
      </div>
      <p className="mt-2 text-[15px] leading-relaxed text-[var(--muted)]">
        One problem. Work it on paper.
      </p>

      <ContinueCard stats={stats} />

      {dueCount > 0 ? <DueReviewCard count={dueCount} /> : null}

      <p className="mt-10 text-sm leading-relaxed text-[var(--muted)]">
        {formatDuration(stats.focusedSeconds)} focused · {stats.lessonsCompleted}{" "}
        {stats.lessonsCompleted === 1 ? "lesson" : "lessons"} ·{" "}
        {studyStreakLabel(stats.streak)}
      </p>

      <nav className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[var(--muted)]">
        <Link href="/learn" className="hover:text-[var(--ink)]">
          Lessons
        </Link>
        <Link href="/plan" className="hover:text-[var(--ink)]">
          Plan
        </Link>
        <Link href="/notes" className="hover:text-[var(--ink)]">
          Notes
        </Link>
        <Link href="/review" className="hover:text-[var(--ink)]">
          Review
        </Link>
      </nav>

      {stats.preview ? <PreviewNote /> : null}
    </div>
  );
}

function PreviewBadge() {
  return (
    <span className="tabular shrink-0 rounded-full border border-[var(--hairline)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">
      Preview
    </span>
  );
}

function ContinueCard({ stats }: { stats: DashboardStats }) {
  const target = stats.continue;
  if (!target) return null;

  return (
    <Link
      href={target.href}
      data-testid="continue-cta"
      className="mt-10 block rounded-[var(--radius-lg)] outline-none focus-visible:shadow-[var(--focus-ring)]"
    >
      <Card
        variant="accent"
        density="roomy"
        interactive
        className="flex items-center justify-between gap-6"
      >
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
            {target.context}
          </p>
          <p className="mt-2 text-xl font-semibold tracking-tight text-[var(--ink)]">
            {target.label}
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-fg)]">
          {continueVerb(target.kind)}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </span>
      </Card>
    </Link>
  );
}

function DueReviewCard({ count }: { count: number }) {
  return (
    <Link
      href="/review"
      data-testid="due-review-cta"
      className="mt-4 block rounded-[var(--radius-lg)] outline-none focus-visible:shadow-[var(--focus-ring)]"
    >
      <Card interactive className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
            Due now
          </p>
          <p className="mt-1.5 text-[15px] font-medium text-[var(--ink)]">
            {count === 1 ? "1 thing" : `${count} things`} to revisit
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-2 text-sm font-medium text-[var(--accent)]">
          Review
          <ArrowRight className="h-4 w-4" aria-hidden />
        </span>
      </Card>
    </Link>
  );
}

function PreviewNote() {
  return (
    <p className="mt-10 text-sm leading-relaxed text-[var(--muted)]">
      This device remembers your place. Sign in to keep progress across
      browsers.
    </p>
  );
}
