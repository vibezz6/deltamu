import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, NotebookPen } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { demoDashboardStats } from "@/features/dashboard/demo";
import { getDashboardStats, getNextFocus } from "@/features/dashboard/queries";
import {
  continueVerb,
  formatDuration,
  studyStreakLabel,
} from "@/features/dashboard/stats";
import { nextFocusLabel } from "@/features/stem/srs";
import type { DashboardStats } from "@/features/dashboard/types";

export const metadata: Metadata = {
  title: "Dashboard",
};

/**
 * /dashboard — the calm, authed home.
 *
 * - Configured + signed in: the owner's real progress (focused time, lessons
 *   completed, topics touched, a quiet activity streak) read owner-only via
 *   {@link getDashboardStats}. A brand-new account simply shows real zeros.
 * - Unconfigured / signed out: the bundled {@link demoDashboardStats} preview,
 *   clearly marked, so the page renders (HTTP 200) and screenshots offline.
 *
 * No gamification — no points, no badges, no fire-streak. Just a quiet "you've
 * been showing up" signal and a prominent way back in.
 */
export default async function DashboardPage() {
  const [live, nextFocus] = await Promise.all([getDashboardStats(), getNextFocus()]);
  const stats = live ?? demoDashboardStats();
  const focusLine = nextFocusLabel(nextFocus);

  return (
    <div className="max-w-2xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
            Your progress
          </p>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[var(--ink)]">
            Welcome back
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            A quiet look at the work you&rsquo;ve put in. No scores, no streaks to
            defend — just where you are.
          </p>
        </div>
        {stats.preview ? <PreviewBadge /> : null}
      </div>

      <ContinueCard stats={stats} />

      {nextFocus && nextFocus.dueCount > 0 ? (
        <DueReviewCard count={nextFocus.dueCount} />
      ) : null}

      <StatsGrid stats={stats} />

      <p className="mt-6 text-sm leading-relaxed text-[var(--muted)]">
        {studyStreakLabel(stats.streak)}.
      </p>

      {focusLine ? (
        <p className="mt-3 text-sm leading-relaxed text-[var(--ink)]">{focusLine}</p>
      ) : null}

      <QuickLinks />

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
          <p className="mt-2 truncate text-lg font-semibold text-[var(--ink)]">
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
      className="mt-4 block rounded-[var(--radius-lg)] outline-none focus-visible:shadow-[var(--focus-ring)]"
    >
      <Card interactive className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
            Due for a second look
          </p>
          <p className="mt-1.5 text-[15px] font-medium text-[var(--ink)]">
            {count === 1 ? "1 thing is" : `${count} things are`} ready to revisit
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

function StatsGrid({ stats }: { stats: DashboardStats }) {
  const items: { label: string; value: string; hint: string }[] = [
    {
      label: "Focused time",
      value: formatDuration(stats.focusedSeconds),
      hint: "Across every lesson",
    },
    {
      label: "Lessons completed",
      value: String(stats.lessonsCompleted),
      hint: stats.lessonsCompleted === 1 ? "lesson finished" : "lessons finished",
    },
    {
      label: "Topics touched",
      value: String(stats.topicsTouched),
      hint: "with mastery underway",
    },
  ];

  return (
    <div className="mt-8 grid gap-4 sm:grid-cols-3">
      {items.map((item) => (
        <Card key={item.label} density="normal">
          <p className="font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
            {item.label}
          </p>
          <p className="tabular mt-3 text-3xl font-semibold tracking-tight text-[var(--ink)]">
            {item.value}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
            {item.hint}
          </p>
        </Card>
      ))}
    </div>
  );
}

function QuickLinks() {
  const links = [
    {
      href: "/learn",
      title: "Lessons",
      body: "Browse the catalog and run the deep-work player.",
      Icon: BookOpen,
    },
    {
      href: "/notes",
      title: "Notes",
      body: "Your notes, all in one calm list.",
      Icon: NotebookPen,
    },
  ];

  return (
    <div className="mt-10 grid gap-4 sm:grid-cols-2">
      {links.map(({ href, title, body, Icon }) => (
        <Link
          key={href}
          href={href}
          className="block rounded-[var(--radius-lg)] outline-none focus-visible:shadow-[var(--focus-ring)]"
        >
          <Card interactive className="flex items-start gap-3">
            <Icon
              className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[var(--accent)]"
              aria-hidden
            />
            <div>
              <p className="text-[15px] font-medium text-[var(--ink)]">{title}</p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                {body}
              </p>
            </div>
          </Card>
        </Link>
      ))}
    </div>
  );
}

function PreviewNote() {
  return (
    <Card variant="quiet" density="roomy" className="mt-10 space-y-2">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
        Sample numbers
      </p>
      <p className="text-sm leading-relaxed text-[var(--muted)]">
        This is a preview with example figures. Connect a Supabase project and
        sign in to see your own focused time, completed lessons, and activity —
        the steps live in{" "}
        <code className="font-mono text-[0.85em] text-[var(--ink)]">SETUP.md</code>.
      </p>
    </Card>
  );
}
