import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { Card } from "@/components/ui/Card";
import {
  listSubjects,
  listTopicsWithLessons,
  type Subject,
  type TopicWithLessons,
} from "@/lib/content/queries";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { getSampleLessons } from "@/features/stem/sampleLessons";
import {
  LOCAL_PROGRESS_COOKIE,
  parseLocalProgress,
} from "@/features/stem/desk/localProgress";

export const metadata: Metadata = {
  title: "Learn",
};

/**
 * The learn home.
 *
 * - Unconfigured (no Supabase): keep the calm placeholder Math card + a short
 *   note on connecting a project. The page must never crash before connect.
 * - Configured: server-fetch the active subjects (math-only for now) with their
 *   topics + published lessons, and render a grouped, linkable list. Live
 *   content only appears once the owner connects a project and the seed is
 *   applied — until then the configured branch simply shows an empty state.
 */
interface LessonStatus {
  completed: Set<string>;
  started: Set<string>;
}

/** The signed-in owner's per-lesson progress (slugs), or empty sets when
 *  unconfigured / anonymous so the catalog stays calm and never throws. */
async function ownerLessonStatus(): Promise<LessonStatus> {
  const empty: LessonStatus = { completed: new Set(), started: new Set() };
  if (!isSupabaseConfigured()) return empty;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return empty;
    const { data: prog } = await supabase
      .from("user_progress")
      .select("lesson_id, status")
      .eq("user_id", user.id);
    const rows = prog ?? [];
    const ids = Array.from(new Set(rows.map((r) => r.lesson_id).filter(Boolean)));
    if (ids.length === 0) return empty;
    const { data: lessons } = await supabase
      .from("lessons")
      .select("id, slug")
      .in("id", ids);
    const idToSlug = new Map((lessons ?? []).map((l) => [l.id, l.slug]));
    const completed = new Set<string>();
    const started = new Set<string>();
    for (const r of rows) {
      const slug = idToSlug.get(r.lesson_id);
      if (!slug) continue;
      if (r.status === "completed") completed.add(slug);
      else if (r.status === "started") started.add(slug);
    }
    return { completed, started };
  } catch {
    return empty;
  }
}

export default async function LearnPage() {
  if (!isSupabaseConfigured()) {
    return <UnconfiguredLearn />;
  }

  const subjects = await listSubjects();
  const sections = await Promise.all(
    subjects.map(async (subject) => ({
      subject,
      topics: await listTopicsWithLessons(subject.slug),
    })),
  );
  const status = await ownerLessonStatus();

  return (
    <div className="max-w-2xl">
      <Header />

      {sections.length === 0 ? (
        <EmptyContentNote />
      ) : (
        <div className="mt-8 space-y-12">
          {sections.map(({ subject, topics }) => (
            <SubjectSection key={subject.id} subject={subject} topics={topics} status={status} />
          ))}
        </div>
      )}

      <p className="mt-10 font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
        Math only · representative lessons run the deep-work player
      </p>
    </div>
  );
}

function Header() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-[var(--ink)]">
        Pick a track
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
        One subject, studied deeply. More opens up as you go.
      </p>
    </>
  );
}

function SubjectSection({
  subject,
  topics,
  status,
}: {
  subject: Subject;
  topics: TopicWithLessons[];
  status: LessonStatus;
}) {
  return (
    <section aria-labelledby={`subject-${subject.slug}`}>
      <div className="flex items-baseline justify-between gap-4">
        <h2
          id={`subject-${subject.slug}`}
          className="text-base font-medium text-[var(--ink)]"
        >
          {subject.title}
        </h2>
        <span className="tabular shrink-0 font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
          {topics.length} {topics.length === 1 ? "topic" : "topics"}
        </span>
      </div>
      {subject.description ? (
        <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
          {subject.description}
        </p>
      ) : null}

      <div className="mt-5 space-y-8">
        {topics.map((topic) => (
          <TopicGroup key={topic.id} topic={topic} status={status} />
        ))}
      </div>
    </section>
  );
}

function TopicGroup({ topic, status }: { topic: TopicWithLessons; status: LessonStatus }) {
  return (
    <div>
      <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
        {topic.title}
      </h3>

      {topic.lessons.length === 0 ? (
        <p className="mt-2 text-sm text-[var(--muted)]">
          Lessons arrive soon.
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {topic.lessons.map((lesson) => (
            <li key={lesson.id}>
              <Link
                href={`/learn/${lesson.slug}`}
                className="block rounded-[var(--radius-lg)] outline-none focus-visible:shadow-[var(--focus-ring)]"
              >
                <Card
                  variant="accent"
                  interactive
                  className="flex items-baseline justify-between gap-4"
                >
                  <div>
                    <p className="text-[15px] font-medium text-[var(--ink)]">
                      {lesson.title}
                    </p>
                    {lesson.summary ? (
                      <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                        {lesson.summary}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <LessonStatusChip slug={lesson.slug} status={status} />
                    {lesson.est_minutes ? (
                      <span className="tabular font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
                        {lesson.est_minutes} min
                      </span>
                    ) : null}
                  </div>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function LessonStatusChip({ slug, status }: { slug: string; status: LessonStatus }) {
  const label = status.completed.has(slug)
    ? "Done"
    : status.started.has(slug)
      ? "In progress"
      : null;
  if (!label) return null;
  return (
    <span className="shrink-0 rounded-full border border-[var(--hairline)] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
      {label}
    </span>
  );
}

function EmptyContentNote() {
  return (
    <Card variant="quiet" density="roomy" className="mt-8 space-y-2">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
        No content yet
      </p>
      <p className="text-sm leading-relaxed text-[var(--muted)]">
        The project is connected, but no active subjects were found. Apply the
        migrations in{" "}
        <code className="font-mono text-[0.85em] text-[var(--ink)]">
          supabase/migrations
        </code>{" "}
        (including the math seed) and refresh.
      </p>
    </Card>
  );
}

async function deviceLessonStatus(): Promise<LessonStatus> {
  const jar = await cookies();
  const local = parseLocalProgress(jar.get(LOCAL_PROGRESS_COOKIE)?.value ?? null);
  if (!local) return { completed: new Set(), started: new Set() };
  const completed = new Set(local.completed);
  const started = new Set<string>();
  if (local.lastSlug && !completed.has(local.lastSlug)) started.add(local.lastSlug);
  return { completed, started };
}

async function UnconfiguredLearn() {
  const sampleLessons = getSampleLessons();
  const status = await deviceLessonStatus();
  return (
    <div className="max-w-2xl">
      <Header />

      <section aria-labelledby="subject-math" className="mt-8">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="subject-math" className="text-base font-medium text-[var(--ink)]">
            Math
          </h2>
          <span className="tabular shrink-0 font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
            {sampleLessons.length} {sampleLessons.length === 1 ? "lesson" : "lessons"}
          </span>
        </div>
        <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
          Number sense, fractions, percents, and algebra — one idea at a time.
          These few run the full deep-work player from bundled content, no setup
          required.
        </p>

        <ul className="mt-5 space-y-3">
          {sampleLessons.map((lesson) => (
            <li key={lesson.slug}>
              <Link
                href={`/learn/${lesson.slug}`}
                className="block rounded-[var(--radius-lg)] outline-none focus-visible:shadow-[var(--focus-ring)]"
              >
                <Card
                  variant="accent"
                  interactive
                  className="flex items-baseline justify-between gap-4"
                >
                  <div>
                    <p className="text-[15px] font-medium text-[var(--ink)]">
                      {lesson.title}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                      {lesson.hook.split(/[.!?]/)[0]}.
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <LessonStatusChip slug={lesson.slug} status={status} />
                    <span className="tabular font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
                      {Math.max(5, lesson.practice.length * 2 + lesson.quiz.length)} min
                    </span>
                  </div>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-6 text-sm leading-relaxed text-[var(--muted)]">
        Connect a Supabase project and apply the migrations to load the full
        catalog and save your progress. The steps live in{" "}
        <code className="font-mono text-[0.85em] text-[var(--ink)]">
          SETUP.md
        </code>
        .
      </p>

      <p className="mt-6 font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
        Math only · this device remembers your place
      </p>
    </div>
  );
}
