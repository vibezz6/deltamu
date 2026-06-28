import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { getLessonBySlug } from "@/lib/content/queries";
import { isSupabaseConfigured } from "@/lib/supabase/env";

interface LessonPageProps {
  params: Promise<{ lessonSlug: string }>;
}

export async function generateMetadata({
  params,
}: LessonPageProps): Promise<Metadata> {
  if (!isSupabaseConfigured()) return { title: "Lesson" };

  const { lessonSlug } = await params;
  const lesson = await getLessonBySlug(lessonSlug);
  return { title: lesson?.title ?? "Lesson" };
}

/**
 * Placeholder lesson surface.
 *
 * Fetches the published lesson (and its ordered problems) by slug so navigation
 * works end-to-end, then renders the title + summary and a calm note that the
 * interactive lesson player arrives later. A missing lesson — or an
 * unconfigured project, where there is nothing to fetch — becomes a 404.
 */
export default async function LessonPage({ params }: LessonPageProps) {
  if (!isSupabaseConfigured()) notFound();

  const { lessonSlug } = await params;
  const lesson = await getLessonBySlug(lessonSlug);
  if (!lesson) notFound();

  const problemCount = lesson.problems.length;

  return (
    <article className="max-w-2xl">
      <Link
        href="/learn"
        className="font-mono text-[11px] uppercase tracking-wide text-[var(--muted)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--accent)]"
      >
        ← Back to lessons
      </Link>

      <h1 className="mt-6 text-2xl font-semibold tracking-tight text-[var(--ink)]">
        {lesson.title}
      </h1>

      {lesson.summary ? (
        <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">
          {lesson.summary}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
        {lesson.est_minutes ? (
          <span className="tabular">{lesson.est_minutes} min</span>
        ) : null}
        <span className="tabular">
          {problemCount} {problemCount === 1 ? "problem" : "problems"}
        </span>
      </div>

      <Card variant="accent" density="roomy" className="mt-8 space-y-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
          Coming soon
        </p>
        <p className="text-base leading-relaxed text-[var(--ink)]">
          The lesson player arrives in a later phase.
        </p>
        <p className="text-sm leading-relaxed text-[var(--muted)]">
          This lesson is seeded and reachable so the path through the app works
          end to end. The interactive reading + practice experience lands with
          the lesson-player port.
        </p>
      </Card>
    </article>
  );
}
