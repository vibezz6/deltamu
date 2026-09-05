import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { demoDashboardStats } from "@/features/dashboard/demo";
import { preferDueReview, resolveLocalContinue } from "@/features/dashboard/resolveContinue";
import { getDashboardStats, getDueReviewCount } from "@/features/dashboard/queries";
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
  dueLocalReviewsInSubject,
  LOCAL_REVIEW_COOKIE,
  parseLocalReview,
} from "@/features/stem/desk/localReview";
import { subjectForLessonSlug } from "@/lib/plan/topics";

export const metadata: Metadata = {
  title: "Continue",
};

async function localDueCount(preview: boolean): Promise<number> {
  if (!preview) return 0;
  const jar = await cookies();
  const queue = parseLocalReview(jar.get(LOCAL_REVIEW_COOKIE)?.value ?? null);
  const progress = parseLocalProgress(jar.get(LOCAL_PROGRESS_COOKIE)?.value ?? null);
  if (!queue) return 0;
  return dueLocalReviewsInSubject(queue, progress?.lastSlug ?? null, Date.now(), subjectForLessonSlug)
    .length;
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
 * Stats stay as a quiet footer. Unsigned traffic uses honest zeros, then
 * overlays this-device progress from the `simplework_progress` cookie.
 */
export default async function DashboardPage() {
  const [live, signedDue] = await Promise.all([
    getDashboardStats(),
    getDueReviewCount(),
  ]);
  const stats = await overlayLocalProgress(live ?? demoDashboardStats());
  const dueCount = stats.preview ? await localDueCount(true) : signedDue;
  const target = preferDueReview(dueCount, stats.continue);
  const firstRun = stats.preview && stats.lessonsCompleted === 0;

  return (
    <div className="mx-auto max-w-xl pt-6">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
        {firstRun ? "Start here" : "Today"}
      </p>
      <div className="mt-3 flex items-start justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)]">
          Continue
        </h1>
        {stats.preview ? <PreviewBadge /> : null}
      </div>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[var(--muted)]">
        {firstRun
          ? "Sitting 01 — whole numbers, about 8 minutes, all on paper."
          : "One problem. Work it on paper."}
      </p>

      <ContinueCard target={target} firstRun={firstRun} />

      <p className="mt-10 text-sm leading-relaxed text-[var(--muted)]">
        {formatDuration(stats.focusedSeconds)} focused · {stats.lessonsCompleted}{" "}
        {stats.lessonsCompleted === 1 ? "lesson" : "lessons"} ·{" "}
        {studyStreakLabel(stats.streak)}
      </p>

      <nav className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-[var(--muted)]">
        <Link href="/learn" className="hover:text-[var(--ink)]">
          Sittings
        </Link>
        <Link href="/review" className="hover:text-[var(--ink)]">
          Review
        </Link>
        <Link href="/notebook" className="hover:text-[var(--ink)]">
          Notebook
        </Link>
        <Link href="/pins" className="hover:text-[var(--ink)]">
          Pins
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

function ContinueCard({
  target,
  firstRun,
}: {
  target: DashboardStats["continue"];
  firstRun: boolean;
}) {
  if (!target) return null;
  const verb =
    firstRun && target.kind === "start" ? "Start today's sitting" : continueVerb(target.kind);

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
        <span className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-6 py-3 text-base font-semibold text-[var(--accent-fg)]">
          {verb}
          <ArrowRight className="h-5 w-5" aria-hidden />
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
