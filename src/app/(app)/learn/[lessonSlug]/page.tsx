import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { getLessonBySlug, listTopicsWithLessons } from "@/lib/content/queries";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getSampleLessonBySlug, getSampleLessons } from "@/features/stem/sampleLessons";
import { dbLessonToPureLesson } from "@/features/stem/dbLesson";
import { LessonPlayer } from "@/features/stem/LessonPlayer";
import { loadLessonCursor } from "@/features/stem/persistence";
import { nextPlayableLesson } from "@/lib/plan/nextLesson";
import type { NextLessonLink } from "@/features/stem/desk/ProblemDesk";

interface LessonPageProps {
  params: Promise<{ lessonSlug: string }>;
}

export async function generateMetadata({
  params,
}: LessonPageProps): Promise<Metadata> {
  const { lessonSlug } = await params;

  // A bundled sample lesson can title the page without any backend.
  const sample = getSampleLessonBySlug(lessonSlug);
  if (sample) return { title: sample.title };

  if (!isSupabaseConfigured()) return { title: "Lesson" };
  const lesson = await getLessonBySlug(lessonSlug);
  return { title: lesson?.title ?? "Lesson" };
}

/**
 * Lesson surface.
 *
 * - If a bundled sample lesson exists for this slug, it wins over DB content
 *   (intentional: offline / e2e demos stay stable). Completion still persists
 *   via the player's server action when Supabase + session are available.
 * - Otherwise load published DB lesson content via dbLessonToPureLesson, or
 *   show a calm "Coming soon" when content is not authored yet.
 */
async function resolveNextLesson(slug: string): Promise<NextLessonLink | null> {
  let catalog: { slug: string; title: string }[] | null = null;
  if (isSupabaseConfigured()) {
    try {
      const topics = await listTopicsWithLessons("math");
      catalog = topics.flatMap((topic) => topic.lessons);
    } catch {
      catalog = null;
    }
  }
  const next = nextPlayableLesson(slug, catalog, getSampleLessons());
  return next ? { slug: next.slug, title: next.title } : null;
}

export default async function LessonPage({ params }: LessonPageProps) {
  const { lessonSlug } = await params;

  const [serverCursor, nextLesson] = await Promise.all([
    loadLessonCursor(lessonSlug),
    resolveNextLesson(lessonSlug),
  ]);

  const sample = getSampleLessonBySlug(lessonSlug);
  if (sample) {
    return (
      <LessonPlayer lesson={sample} initialCursor={serverCursor} nextLesson={nextLesson} />
    );
  }

  if (!isSupabaseConfigured()) notFound();

  const lesson = await getLessonBySlug(lessonSlug);
  if (!lesson) notFound();

  // A published DB lesson with authored content runs the full deep-work player,
  // exactly like a bundled sample (completion persists via the player's server
  // action). Until its content is authored, fall through to the calm
  // "Coming soon" placeholder below.
  const pureLesson = dbLessonToPureLesson(lesson);
  if (pureLesson) {
    return (
      <LessonPlayer
        lesson={pureLesson}
        initialCursor={serverCursor}
        nextLesson={nextLesson}
      />
    );
  }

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
          The lesson player arrives for this lesson in a later phase.
        </p>
        <p className="text-sm leading-relaxed text-[var(--muted)]">
          This lesson is seeded and reachable so the path through the app works
          end to end. A few representative lessons already run the full
          deep-work player from bundled content.
        </p>
      </Card>
    </article>
  );
}
