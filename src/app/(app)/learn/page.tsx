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
import { getOfflineCatalog } from "@/features/stem/catalog";
import {
  LOCAL_PROGRESS_COOKIE,
  parseLocalProgress,
} from "@/features/stem/desk/localProgress";
import { englishTitleParts } from "@/features/stem/desk/bilingual";
import { FormulaTrack } from "@/features/stem/FormulaTrack";
import { LEGACY_COOKIE, legacyOpen } from "@/features/prep/gate";
import { PREP_TRACK_A, getPrepSittingBySlug } from "@/features/stem/prep";
import { SIZE_THE_BOOK_LESSONS } from "@/features/stem/sizeTheBook";
import { ADULT_MONEY_LESSONS } from "@/features/stem/adultMoney";
import { ODDS_LIFE_LESSONS } from "@/features/stem/oddsLife";
import { LIFE_MATH_LESSONS } from "@/features/stem/lifeMath";
import {
  ADULT_MONEY_SLUGS,
  ALL_TRACK_SLUGS,
  LIFE_MATH_SLUGS,
  ODDS_LIFE_SLUGS,
  SIZE_THE_BOOK_SLUGS,
} from "@/lib/plan/topics";
import type { PureLesson } from "@/features/stem/sampleLessons";

export const metadata: Metadata = {
  title: "Sittings",
};

/**
 * The learn home.
 *
 * - Unconfigured (no Supabase): render the seeded catalog from the committed
 *   snapshot so unsigned study has the full list. Never crash.
 * - Configured: server-fetch the live subjects + published lessons.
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
  const live = await Promise.all(
    subjects.map(async (subject) => ({
      subject,
      topics: await listTopicsWithLessons(subject.slug),
    })),
  );
  const liveSlugs = new Set(live.map((section) => section.subject.slug));
  const extra = getOfflineCatalog().subjects.filter(
    (section) => !liveSlugs.has(section.subject.slug),
  );
  const rank = (slug: string) => (slug === "math" ? 0 : slug === "english" ? 1 : 9);
  const sections = [...extra, ...live].sort(
    (a, b) => rank(a.subject.slug) - rank(b.subject.slug),
  );
  const status = await ownerLessonStatus();
  const jar = await cookies();
  const showLegacy = legacyOpen(jar.get(LEGACY_COOKIE)?.value ?? null);

  return <LearnCatalog sections={sections} status={status} showLegacy={showLegacy} />;
}

function LearnCatalog({
  sections,
  status,
  showLegacy,
}: {
  sections: Array<{
    subject: Pick<Subject, "id" | "slug" | "title" | "description">;
    topics: Array<
      Pick<TopicWithLessons, "id" | "title"> & {
        lessons: Array<
          Pick<
            TopicWithLessons["lessons"][number],
            "id" | "slug" | "title" | "summary" | "est_minutes"
          >
        >;
      }
    >;
  }>;
  status: LessonStatus;
  showLegacy: boolean;
}) {
  if (sections.length === 0) {
    return (
      <div className="max-w-2xl">
        <PrepTrackSection status={status} />
        <EmptyContentNote />
      </div>
    );
  }

  const english = sections.find((section) => section.subject.slug === "english");
  const math = sections.find((section) => section.subject.slug === "math");
  const rest = sections.filter(
    (section) => section.subject.slug !== "english" && section.subject.slug !== "math",
  );
  const legacyCount = sections.reduce(
    (n, section) =>
      n + section.topics.reduce((m, topic) => m + topic.lessons.length, 0),
    0,
  );

  return (
    <div className={english || math ? "max-w-3xl" : "max-w-2xl"}>
      <PrepTrackSection status={status} />

      <details
        id="legacy-archive"
        open={showLegacy || undefined}
        className="group mt-16 scroll-mt-20 border-t border-[var(--hairline)] pt-10"
      >
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded text-sm font-medium text-[var(--muted)] outline-none transition-colors hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] [&::-webkit-details-marker]:hidden">
          <span aria-hidden className="font-mono text-[12px] group-open:hidden">+</span>
          <span aria-hidden className="font-mono text-[12px] hidden group-open:inline">−</span>
          Legacy archive · old Simplework catalog
        </summary>
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
          {showLegacy ? (
            <>
              Archive, not the curriculum. Hide it again in{" "}
              <Link href="/settings#archive" className="underline underline-offset-4 hover:text-[var(--ink)]">
                Settings · Archive
              </Link>
              .
            </>
          ) : (
            <>
              {legacyCount} archived sittings stay here, out of the way. Open
              them in{" "}
              <Link href="/settings#archive" className="underline underline-offset-4 hover:text-[var(--ink)]">
                Settings · Archive
              </Link>
              .
            </>
          )}
        </p>
        {showLegacy ? (
        <div className="mt-8">
          {math || english ? <LearnIndex hasMath={Boolean(math)} /> : null}
          {math ? (
            <MathCourse topics={math.topics} status={status} asHeading="h2" />
          ) : (
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--ink)]">Lessons</h2>
          )}

          {english ? (
            <div className={math ? "mt-16 border-t border-[var(--hairline)] pt-10" : undefined}>
              <EnglishCourse topics={english.topics} status={status} />
            </div>
          ) : null}

          {rest.map((section) => (
            <div key={section.subject.id} className="mt-16">
              <SubjectSection
                subject={section.subject}
                topics={section.topics}
                status={status}
              />
            </div>
          ))}
        </div>
        ) : null}
      </details>
    </div>
  );
}

function PrepTrackSection({ status }: { status: LessonStatus }) {
  return (
    <section aria-labelledby="prep-track-heading">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
        Prep · Track A
      </p>
      <h1
        id="prep-track-heading"
        className="mt-3 text-3xl font-semibold tracking-tight text-[var(--ink)]"
      >
        Foundations
      </h1>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[var(--muted)]">
        Ten sittings, paper-first. Start with 01 and walk the track.
      </p>
      <ol className="mt-6 list-none p-0">
        {PREP_TRACK_A.map((entry) => {
          const sitting = entry.slug ? getPrepSittingBySlug(entry.slug) : null;
          if (!sitting) {
            return (
              <li
                key={entry.n}
                className="flex items-baseline gap-4 border-t border-[var(--hairline)] py-3.5 last:border-b"
              >
                <span
                  className="w-6 shrink-0 font-mono text-[13px] tabular-nums text-[var(--muted)]"
                  aria-hidden
                >
                  {entry.n}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-medium text-[var(--muted)]">
                    {entry.title}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                  Soon
                </span>
              </li>
            );
          }
          const formula = sitting.teach?.[0]?.takeaway ?? "";
          const done = status.completed.has(sitting.slug);
          const started = status.started.has(sitting.slug);
          const highlight = !done;
          return (
            <li key={sitting.id}>
              <Link
                href={`/learn/${sitting.slug}`}
                className="flex items-baseline gap-4 rounded-[var(--radius)] border-t border-[var(--hairline)] py-4 outline-none transition-colors last:border-b hover:bg-[var(--surface)] focus-visible:shadow-[var(--focus-ring)]"
              >
                <span
                  className={
                    highlight
                      ? "w-6 shrink-0 font-mono text-[13px] tabular-nums text-[var(--ink)]"
                      : "w-6 shrink-0 font-mono text-[13px] tabular-nums text-[var(--muted)]"
                  }
                  aria-hidden
                >
                  {entry.n}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={
                      highlight
                        ? "text-[15px] font-medium text-[var(--ink)]"
                        : "text-[15px] font-medium text-[var(--muted)]"
                    }
                  >
                    {sitting.title}
                  </p>
                  {formula ? (
                    <p
                      className={
                        highlight
                          ? "mt-1 font-mono text-[13px] leading-snug text-[var(--ink)]"
                          : "mt-1 font-mono text-[13px] leading-snug text-[var(--muted)]"
                      }
                    >
                      {formula}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <LessonStatusChip slug={sitting.slug} status={status} />
                  {done || started ? null : (
                    <span className="shrink-0 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--accent)]">
                      Next
                    </span>
                  )}
                  <span className="tabular font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
                    8 min
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function LearnIndex({ hasMath }: { hasMath: boolean }) {
  const links = hasMath
    ? [
        { href: "#size-the-book-heading", label: "Size the book" },
        { href: "#adult-money-heading", label: "Adult money" },
        { href: "#odds-heading", label: "Odds" },
        { href: "#life-math-heading", label: "Hours" },
        { href: "#math-heading", label: "Math" },
        { href: "#english-heading", label: "English" },
      ]
    : [{ href: "#english-heading", label: "English" }];
  return (
    <nav
      aria-label="On this page"
      className="sticky top-0 z-10 mb-8 flex max-w-full flex-wrap gap-x-4 gap-y-2 overflow-x-clip border-b border-[var(--hairline)] bg-[var(--bg)]/95 py-3 backdrop-blur"
    >
      {links.map((link) => (
        <a
          key={link.href}
          href={link.href}
          className="rounded outline-none text-sm text-[var(--muted)] transition-colors hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
        >
          {link.label}
        </a>
      ))}
    </nav>
  );
}

function EnglishCourse({
  topics,
  status,
}: {
  topics: Array<
    Pick<TopicWithLessons, "id" | "title"> & {
      lessons: Array<
        Pick<
          TopicWithLessons["lessons"][number],
          "id" | "slug" | "title" | "summary" | "est_minutes"
        >
      >;
    }
  >;
  status: LessonStatus;
}) {
  return (
    <section aria-labelledby="english-heading">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
        English
      </p>
      <h2
        id="english-heading"
        className="mt-3 text-3xl font-semibold tracking-tight text-[var(--ink)]"
      >
        English from zero
      </h2>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[var(--muted)]">
        De cero. De oído. English and español de Honduras — not Spain. One
        sitting. Paper. Say it out loud.
      </p>
      <div className="mt-14 space-y-16">
        {topics.map((topic) => (
          <TopicGroup key={topic.id} topic={topic} status={status} english />
        ))}
      </div>
    </section>
  );
}

function sittings(slugs: readonly string[], lessons: PureLesson[]) {
  return slugs
    .map((slug) => {
      const lesson = lessons.find((row) => row.slug === slug);
      if (!lesson) return null;
      return {
        id: lesson.id,
        slug,
        title: lesson.title,
        formula: lesson.teach?.[0]?.takeaway ?? "",
      };
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row));
}

function MathCourse({
  topics,
  status,
  asHeading = "h1",
}: {
  topics: Array<
    Pick<TopicWithLessons, "id" | "title"> & {
      lessons: Array<
        Pick<
          TopicWithLessons["lessons"][number],
          "id" | "slug" | "title" | "summary" | "est_minutes"
        >
      >;
    }
  >;
  status: LessonStatus;
  asHeading?: "h1" | "h2";
}) {
  const Heading = asHeading;
  const rest = topics
    .map((topic) => ({
      ...topic,
      lessons: topic.lessons.filter((lesson) => !ALL_TRACK_SLUGS.has(lesson.slug)),
    }))
    .filter((topic) => topic.lessons.length > 0);

  const book = sittings(SIZE_THE_BOOK_SLUGS, SIZE_THE_BOOK_LESSONS);
  const money = sittings(ADULT_MONEY_SLUGS, ADULT_MONEY_LESSONS);
  const odds = sittings(ODDS_LIFE_SLUGS, ODDS_LIFE_LESSONS);
  const life = sittings(LIFE_MATH_SLUGS, LIFE_MATH_LESSONS);

  return (
    <section aria-labelledby="math-heading">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
        Math
      </p>
      <Heading
        id="math-heading"
        className="mt-3 text-3xl font-semibold tracking-tight text-[var(--ink)]"
      >
        Math from zero
      </Heading>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[var(--muted)]">
        One sitting. Paper. A picture, then the move.
      </p>
      {book.length > 0 ? (
        <div className="mt-14">
          <FormulaTrack
            headingId="size-the-book-heading"
            title="Size the book"
            kicker="Start here · Track 1"
            legend="~$4k · $30 risk · 2R · 2–4 nanos · 0.50 tick"
            blurb="Math that sizes a trade. Copy the line, then do it on a nano."
            sittings={book}
            status={status}
          />
        </div>
      ) : null}
      {money.length > 0 ? (
        <div className="mt-14">
          <FormulaTrack
            headingId="adult-money-heading"
            title="Adult money"
            kicker="Track 2"
            legend="Wage · tax · rent · inflation · $30 days"
            blurb="The same percent move, on a paycheck and a book."
            sittings={money}
            status={status}
          />
        </div>
      ) : null}
      {odds.length > 0 ? (
        <div className="mt-14">
          <FormulaTrack
            headingId="odds-heading"
            title="Odds"
            kicker="Track 3"
            legend="n=1 proves nothing · p > 1/3 · stop the day"
            blurb="Streaks are not an edge. Write the dollars."
            sittings={odds}
            status={status}
          />
        </div>
      ) : null}
      {life.length > 0 ? (
        <div className="mt-14">
          <FormulaTrack
            headingId="life-math-heading"
            title="Hours and the rest"
            kicker="Track 4"
            legend="Sleep · screen · km/h · lempiras · 72"
            blurb="Free-time math that is not a ticket and not SAT."
            sittings={life}
            status={status}
          />
        </div>
      ) : null}
      <details open className="group mt-14">
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded text-sm font-medium text-[var(--muted)] outline-none transition-colors hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] [&::-webkit-details-marker]:hidden">
          <span aria-hidden className="font-mono text-[12px] group-open:hidden">+</span>
          <span aria-hidden className="font-mono text-[12px] hidden group-open:inline">−</span>
          Math from zero · full list
        </summary>
        <div className="mt-8 space-y-16">
          {rest.map((topic) => (
            <TopicGroup key={topic.id} topic={topic} status={status} />
          ))}
        </div>
      </details>
    </section>
  );
}

function SubjectSection({
  subject,
  topics,
  status,
  quiet = false,
}: {
  subject: Pick<Subject, "id" | "slug" | "title" | "description">;
  topics: Array<Pick<TopicWithLessons, "id" | "title"> & {
    lessons: Array<
      Pick<TopicWithLessons["lessons"][number], "id" | "slug" | "title" | "summary" | "est_minutes">
    >;
  }>;
  status: LessonStatus;
  quiet?: boolean;
}) {
  return (
    <section aria-labelledby={`subject-${subject.slug}`}>
      <div className="flex items-baseline justify-between gap-4">
        <h2
          id={`subject-${subject.slug}`}
          className={
            quiet
              ? "text-base font-medium text-[var(--muted)]"
              : "text-base font-medium text-[var(--ink)]"
          }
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

function TopicGroup({
  topic,
  status,
  english = false,
}: {
  topic: {
    id: string;
    title: string;
    lessons: Array<{
      id: string;
      slug: string;
      title: string;
      summary: string | null;
      est_minutes: number | null;
    }>;
  };
  status: LessonStatus;
  english?: boolean;
}) {
  const heading = english ? englishTitleParts(topic.title) : null;
  return (
    <div>
      {heading ? (
        <h3 className="text-lg font-semibold tracking-tight text-[var(--ink)]">
          <span className="block">{heading.en}</span>
          {heading.es ? (
            <span className="mt-1 block text-[0.95rem] font-normal text-[var(--muted)]">
              {heading.es}
            </span>
          ) : null}
        </h3>
      ) : (
        <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
          {topic.title}
        </h3>
      )}

      {topic.lessons.length === 0 ? (
        <p className="mt-2 text-sm text-[var(--muted)]">
          Lessons arrive soon.
        </p>
      ) : (
        <ul className={english ? "mt-6 space-y-5" : "mt-3 space-y-3"}>
          {topic.lessons.map((lesson) => {
            const names = english ? englishTitleParts(lesson.title) : null;
            return (
              <li key={lesson.id}>
                <Link
                  href={`/learn/${lesson.slug}`}
                  className="block rounded-[var(--radius-lg)] outline-none focus-visible:shadow-[var(--focus-ring)]"
                >
                  <Card
                    variant={english ? "default" : "accent"}
                    density={english ? "roomy" : "normal"}
                    interactive
                    className="flex items-baseline justify-between gap-6"
                  >
                    <div className="min-w-0">
                      {names ? (
                        <>
                          <p className="text-[1.05rem] font-medium text-[var(--ink)]">
                            {names.en}
                          </p>
                          {names.es ? (
                            <p className="mt-1.5 text-[0.95rem] leading-relaxed text-[var(--muted)]">
                              {names.es}
                            </p>
                          ) : null}
                        </>
                      ) : (
                        <>
                          <p className="text-[15px] font-medium text-[var(--ink)]">
                            {lesson.title}
                          </p>
                          {lesson.summary ? (
                            <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                              {lesson.summary}
                            </p>
                          ) : null}
                        </>
                      )}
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
            );
          })}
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
  const { subjects } = getOfflineCatalog();
  const status = await deviceLessonStatus();
  const jar = await cookies();
  const showLegacy = legacyOpen(jar.get(LEGACY_COOKIE)?.value ?? null);
  return <LearnCatalog sections={subjects} status={status} showLegacy={showLegacy} />;
}
