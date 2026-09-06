import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { getLessonBySlug, listTopicsWithLessons } from "@/lib/content/queries";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  getGeneratedLessonBySlug,
  getPlayableLessonBySlug,
  getPlayableLessons,
} from "@/features/stem/catalog";
import { getSampleLessonBySlug } from "@/features/stem/sampleLessons";
import { dbLessonToPureLesson } from "@/features/stem/dbLesson";
import { LessonPlayer } from "@/features/stem/LessonPlayer";
import { SittingOutline } from "@/features/prep/SittingOutline";
import { getOutline } from "@/features/prep/outline";
import { loadLessonCursor } from "@/features/stem/persistence";
import { nextPlayableLesson } from "@/lib/plan/nextLesson";
import { sliceCatalogForContinue, subjectForLessonSlug, trackSlugsFor } from "@/lib/plan/topics";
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

  const generated = getGeneratedLessonBySlug(lessonSlug);
  if (generated) return { title: generated.title };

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
 * - Unsigned / no env: play the generated snapshot when authored.
 * - Otherwise load published DB lesson content via dbLessonToPureLesson, or
 *   show a calm "Coming soon" when content is not authored yet.
 */
async function resolveNextLesson(slug: string): Promise<NextLessonLink | null> {
  const playableAll = getPlayableLessons();
  const named = trackSlugsFor(slug);
  const playable = named
    ? named
        .map((trackSlug) => playableAll.find((lesson) => lesson.slug === trackSlug))
        .filter((lesson): lesson is NonNullable<typeof lesson> => Boolean(lesson))
    : sliceCatalogForContinue(playableAll, slug);
  let catalog: { slug: string; title: string }[] = playable;
  if (!named && isSupabaseConfigured()) {
    try {
      const subject = subjectForLessonSlug(slug) ?? "math";
      const topics = await listTopicsWithLessons(subject);
      const live = topics.flatMap((topic) => topic.lessons);
      if (live.length > 0) catalog = live;
    } catch {
      catalog = playable;
    }
  }
  const next = nextPlayableLesson(slug, catalog, playable);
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
      <PrepOpenFlow
        slug={lessonSlug}
        lesson={sample}
        serverCursor={serverCursor}
        nextLesson={nextLesson}
      />
    );
  }

  if (!isSupabaseConfigured()) {
    const generatedPlayable = getPlayableLessonBySlug(lessonSlug);
    if (generatedPlayable) {
      return (
        <PrepOpenFlow
          slug={lessonSlug}
          lesson={generatedPlayable}
          serverCursor={serverCursor}
          nextLesson={nextLesson}
        />
      );
    }
    const generated = getGeneratedLessonBySlug(lessonSlug);
    if (!generated) notFound();
    return (
      <ComingSoon
        title={generated.title}
        summary={generated.summary}
        estMinutes={generated.est_minutes}
        problemCount={generated.problems.length}
      />
    );
  }

  const lesson = await getLessonBySlug(lessonSlug);
  if (!lesson) notFound();

  // A published DB lesson with authored content runs the full deep-work player,
  // exactly like a bundled sample (completion persists via the player's server
  // action). Until its content is authored, fall through to the calm
  // "Coming soon" placeholder below.
  const pureLesson = dbLessonToPureLesson(lesson);
  if (pureLesson) {
    return (
      <PrepOpenFlow
        slug={lessonSlug}
        lesson={pureLesson}
        serverCursor={serverCursor}
        nextLesson={nextLesson}
      />
    );
  }

  return (
    <ComingSoon
      title={lesson.title}
      summary={lesson.summary}
      estMinutes={lesson.est_minutes}
      problemCount={lesson.problems.length}
    />
  );
}

/**
 * PrepOpenFlow — orientation before the rail. For Track A sittings the outline
 * (Goal/Why/3 beats) renders above the desk; the desk queue itself is untouched.
 * Non-Prep lessons render the player alone. Leaving the outline never writes
 * progress or cursor — commitment is reversible by design.
 */
function PrepOpenFlow({
  slug,
  lesson,
  serverCursor,
  nextLesson,
}: {
  slug: string;
  lesson: Parameters<typeof LessonPlayer>[0]["lesson"];
  serverCursor: Parameters<typeof LessonPlayer>[0]["initialCursor"];
  nextLesson: NextLessonLink | null;
}) {
  const outline = getOutline(slug);
  if (!outline) {
    return <LessonPlayer lesson={lesson} initialCursor={serverCursor} nextLesson={nextLesson} />;
  }
  const resuming = serverCursor !== null && serverCursor !== undefined;
  return (
    <div className="mx-auto max-w-2xl px-4 pt-2 sm:px-0">
      <a
        href="/today"
        className="desk-print-hide font-mono text-[11px] uppercase tracking-wide text-[var(--muted)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--accent)]"
      >
        ← Back to Today
      </a>
      {resuming ? (
        <details className="mb-6 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-4">
          <summary className="cursor-pointer list-none text-sm font-medium text-[var(--ink)] [&::-webkit-details-marker]:hidden">
            Orientation · Sitting {outline.n} (resume — desk kept your place)
          </summary>
          <div className="mt-3">
            <SittingOutline outline={outline} />
          </div>
        </details>
      ) : (
        <div className="mb-6">
          <SittingOutline outline={outline} />
        </div>
      )}
      <PrepPrintSheet
        title={outline.title}
        n={outline.n}
        goal={outline.goal}
        worked={lesson.workedExamples[0]}
        tries={lesson.tryIt}
      />
      <div id="desk" className="scroll-mt-6">
        <LessonPlayer lesson={lesson} initialCursor={serverCursor} nextLesson={nextLesson} />
      </div>
    </div>
  );
}

/**
 * PrepPrintSheet — one-sitting paper sheet, print only. Title, Goal, Worked
 * reminder, numbered Try prompts, blank working room. No Check answers.
 */
function PrepPrintSheet({
  title,
  n,
  goal,
  worked,
  tries,
}: {
  title: string;
  n: string;
  goal: string;
  worked: { problem: string } | undefined;
  tries: ReadonlyArray<string | { prompt: string }>;
}) {
  return (
    <div className="hidden print:block" data-testid="print-sheet">
      <h2>
        Sitting {n} · {title}
      </h2>
      <p>Goal: {goal}</p>
      {worked ? <p>Worked reminder: {worked.problem}</p> : null}
      <ol>
        {tries.map((attempt, i) => (
          <li key={i}>
            {i + 1}. {typeof attempt === "string" ? attempt : attempt.prompt}
          </li>
        ))}
      </ol>
      <p>Working room: ___________________________</p>
    </div>
  );
}

function ComingSoon({
  title,
  summary,
  estMinutes,
  problemCount,
}: {
  title: string;
  summary: string | null;
  estMinutes: number | null;
  problemCount: number;
}) {
  return (
    <article className="max-w-2xl">
        <Link
          href="/learn"
          className="font-mono text-[11px] uppercase tracking-wide text-[var(--muted)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--accent)]"
        >
          ← Back to sittings
        </Link>

      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--ink)]">
        {title}
      </h1>

      {summary ? (
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[var(--muted)]">{summary}</p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
        {estMinutes ? <span className="tabular">{estMinutes} min</span> : null}
        <span className="tabular">
          {problemCount} {problemCount === 1 ? "problem" : "problems"}
        </span>
      </div>

      <Card variant="accent" density="roomy" className="mt-10 space-y-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
          Sitting not ready
        </p>
        <p className="text-base leading-relaxed text-[var(--ink)]">
          This Track A sitting is still being written. Your ten sittings live on Today.
        </p>
        <p className="text-sm leading-relaxed text-[var(--muted)]">
          Nothing here needs doing — head back and work the next ready sitting on paper.
        </p>
        <div className="pt-2">
          <Link
            href="/today"
            className="inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-fg)]"
          >
            Open Today
          </Link>
        </div>
      </Card>
    </article>
  );
}
