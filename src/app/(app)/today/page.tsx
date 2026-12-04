import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { demoDashboardStats } from "@/features/dashboard/demo";
import { preferDueReview, resolveLocalContinue } from "@/features/dashboard/resolveContinue";
import { getDashboardStats, getDueReviewCount } from "@/features/dashboard/queries";
import {
  continueVerb,
} from "@/features/dashboard/stats";
import type { DashboardStats } from "@/features/dashboard/types";
import { getPlayableLessons } from "@/features/stem/catalog";
import { PREP_TRACK_A } from "@/features/stem/prep";
import { trackProgress } from "@/features/prep/store";
import { TodayFeedClient } from "@/features/deltamu/TodayFeedClient";
import { HomeNotes, HomePins } from "../dashboard/HomePersonal";
import { ProfileChip } from "../dashboard/ProfileChip";
import { RitualPanel } from "../dashboard/RitualPanel";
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
  title: "Today",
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
 * /today — the Prep front door. Personal home renders immediately while the
 * collapsed Classic Desk archive streams in via Suspense without blocking navigation.
 */
export default function TodayPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-10 pt-2">
      <TodayFeedClient />

      <Suspense fallback={null}>
        <ClassicDeskArchive />
      </Suspense>
    </div>
  );
}

async function ClassicDeskArchive() {
  const [live, signedDue] = await Promise.all([
    getDashboardStats(),
    getDueReviewCount(),
  ]);
  const stats = await overlayLocalProgress(live ?? demoDashboardStats());
  const dueCount = stats.preview ? await localDueCount(true) : signedDue;
  const target = preferDueReview(dueCount, stats.continue);
  const firstRun = stats.preview && stats.lessonsCompleted === 0;
  const jar = await cookies();
  const device = parseLocalProgress(jar.get(LOCAL_PROGRESS_COOKIE)?.value ?? null);
  const completed = new Set(device?.completed ?? []);
  const lastSlug = device?.lastSlug ?? null;

  return (
    <details className="group rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)]">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-medium text-[var(--muted)] hover:text-[var(--ink)] [&::-webkit-details-marker]:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <span>Classic Paper-First Desk &amp; Track A Sittings (10 lessons)</span>
          {stats.preview ? <PreviewBadge /> : null}
        </div>
        <span className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--accent)] group-open:hidden">
          Show
        </span>
        <span className="hidden font-mono text-xs uppercase tracking-[0.12em] text-[var(--muted)] group-open:inline">
          Hide
        </span>
      </summary>

      <div className="border-t border-[var(--hairline)] px-5 pb-6 pt-4">
        <div className="mb-2 flex justify-end">
          <ProfileChip />
        </div>
        <ContinueCard target={target} firstRun={firstRun} />
        {target ? <RitualPanel href={target.href} sittingLabel={target.label} /> : null}
        <TrackMap completed={completed} lastSlug={lastSlug} />
        <HomePins />
        <HomeNotes />
      </div>
    </details>
  );
}

function TrackMap({
  completed,
  lastSlug,
}: {
  completed: Set<string>;
  lastSlug: string | null;
}) {
  const statuses = new Map(
    trackProgress(
      PREP_TRACK_A.map((entry) => entry.slug ?? `soon-${entry.n}`),
      { v: 1, completed: [...completed], lastSlug },
    ).map((t) => [t.slug, t.status]),
  );
  const built = PREP_TRACK_A.filter((entry) => entry.slug !== null);
  const doneCount = built.filter((entry) => completed.has(entry.slug!)).length;
  const nextEntry = built.find((entry) => !completed.has(entry.slug!)) ?? null;
  const complete = built.length > 0 && doneCount === built.length;
  return (
    <section aria-labelledby="track-map-heading" className="mt-10" data-testid="track-map">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="track-map-heading" className="prep-title">
          Track A · Foundations
        </h2>
        <Link href="/learn" className="text-[13px] text-[var(--muted)] hover:text-[var(--ink)]">
          All sittings
        </Link>
      </div>
      <ol className="mt-3 list-none p-0">
        {PREP_TRACK_A.map((entry) => {
          const status = statuses.get(entry.slug ?? `soon-${entry.n}`);
          const done = status === "done";
          const started = status === "in_progress";
          const chip = done ? "Done" : started ? "In progress" : entry.slug ? "Next" : "Soon";
          const chipTone = done
            ? "text-[var(--ok)]"
            : started
              ? "text-[var(--muted)]"
              : "text-[var(--accent)]";
          const isNext = !complete && nextEntry?.n === entry.n;
          const action = done
            ? `Review Sitting ${entry.n} orientation`
            : started
              ? `Resume Sitting ${entry.n} orientation`
              : `Open Sitting ${entry.n} orientation`;
          const row = (
            <>
              <span
                className="w-6 shrink-0 font-mono text-[13px] tabular-nums text-[var(--muted)]"
                aria-hidden
              >
                {entry.n}
              </span>
              <span className="min-w-0 flex-1 truncate text-[15px] text-[var(--ink)]">
                {entry.title}
              </span>
              <span className={`shrink-0 font-mono text-[11px] uppercase tracking-[0.12em] ${chipTone}`}>
                {chip}
              </span>
            </>
          );
          return (
            <li key={entry.n} className="border-t border-[var(--hairline)] last:border-b">
              {entry.slug ? (
                <Link
                  href={`/learn/${entry.slug}`}
                  aria-label={`Sitting ${entry.n} · ${entry.title} — ${action}`}
                  className={`flex min-h-11 items-baseline gap-4 rounded-[var(--radius)] py-3 outline-none transition-colors hover:bg-[var(--surface)] focus-visible:shadow-[var(--focus-ring)] ${isNext ? "border-l-2 border-l-[var(--accent)] pl-3" : ""}`}
                >
                  {row}
                </Link>
              ) : (
                <div className="flex min-h-11 items-baseline gap-4 py-3 opacity-70">{row}</div>
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
        {complete ? (
          <>
            Track A complete — steady work. Revisit{" "}
            <Link href="/review" className="underline underline-offset-4 hover:text-[var(--ink)]">
              Review
            </Link>{" "}
            or jot what stuck in the{" "}
            <Link href="/notebook" className="underline underline-offset-4 hover:text-[var(--ink)]">
              Notebook
            </Link>
            .
          </>
        ) : nextEntry ? (
          <>
            Sitting {nextEntry.n} is next · {doneCount} of {built.length} done.
          </>
        ) : null}
      </p>
    </section>
  );
}

function PreviewBadge() {  return (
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
      data-open-target={target.label}
      className="mt-8 block rounded-[var(--radius-lg)] outline-none focus-visible:shadow-[var(--focus-ring)]"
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
