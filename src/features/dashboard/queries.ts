import "server-only";

import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { listTopicsWithLessons } from "@/lib/content/queries";
import { nextUnfinishedLesson } from "@/lib/plan/nextLesson";
import { studyStreak, toDayKey } from "./stats";
import type { ContinueTarget, DashboardStats } from "./types";

/**
 * Owner-only dashboard reads.
 *
 * {@link getDashboardStats} returns the signed-in owner's real progress, or
 * `null` when Supabase is unconfigured / nobody is signed in — the page then
 * falls back to the bundled {@link demoDashboardStats} preview. All reads run
 * against the caller's session client (anon key + cookies), so owner-only RLS
 * (`auth.uid() = user_id`) scopes every row; the explicit `eq("user_id", …)`
 * filters are defence-in-depth on top of that. The service-role key is never
 * touched here.
 *
 * A brand-new signed-in user (no progress yet) gets real zeros and a "start"
 * CTA — NOT the demo — so the preview badge only ever marks unauthenticated
 * traffic.
 */

/** Resolve the session client + owner id, or null when unconfigured/anonymous. */
async function owner() {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;
    return { supabase, userId: user.id };
  } catch {
    return null;
  }
}

interface LessonMeta {
  slug: string;
  title: string;
  topicId: string | null;
}

interface ProgressRow {
  lesson_id: string;
  status: string;
  time_spent_seconds: number | null;
  updated_at: string | null;
}

/** One published lesson in canonical catalog order. */
interface CatalogLesson {
  id: string;
  slug: string;
  title: string;
}

/**
 * Choose the prominent "Continue" target from the owner's progress:
 *   - the most-recently-touched in-progress lesson → "Resume" that lesson
 *   - else, if anything is finished                → "Continue" the next lesson
 *   - else (a clean slate)                         → "Start" the first lesson
 *
 * The "next"/"start" cases deep-link straight to the specific next-unfinished
 * lesson (in catalog order) rather than dumping to the generic catalog or the
 * plan, so Continue always lands on one concrete task.
 */
function resolveContinue(
  rows: ProgressRow[],
  lessons: Map<string, LessonMeta>,
  catalog: CatalogLesson[],
): ContinueTarget {
  const inProgress = rows
    .filter((row) => row.status === "started" && lessons.has(row.lesson_id))
    .sort((a, b) => (b.updated_at ?? "").localeCompare(a.updated_at ?? ""));

  const resume = inProgress[0];
  if (resume) {
    const meta = lessons.get(resume.lesson_id)!;
    return {
      href: `/learn/${meta.slug}`,
      label: meta.title,
      context: "Pick up where you left off",
      kind: "resume",
    };
  }

  const completedSlugs = new Set(
    rows
      .filter((row) => row.status === "completed")
      .map((row) => lessons.get(row.lesson_id)?.slug)
      .filter((slug): slug is string => Boolean(slug)),
  );
  const next = nextUnfinishedLesson(catalog, completedSlugs);

  if (rows.some((row) => row.status === "completed")) {
    if (next) {
      return {
        href: `/learn/${next.slug}`,
        label: next.title,
        context: "Next in your plan",
        kind: "next",
      };
    }
    // Everything published is complete — let them choose from the plan.
    return {
      href: "/plan",
      label: "Choose your next lesson",
      context: "From your plan",
      kind: "next",
    };
  }

  // Clean slate: start at the first lesson when the catalog is known.
  if (next) {
    return {
      href: `/learn/${next.slug}`,
      label: next.title,
      context: "Begin with the basics",
      kind: "start",
    };
  }
  return {
    href: "/learn",
    label: "Start your first lesson",
    context: "Begin with the basics",
    kind: "start",
  };
}

/**
 * The signed-in owner's real dashboard stats, or `null` to fall back to the
 * demo. Any unexpected read failure also returns `null` so the page degrades to
 * the calm preview rather than throwing.
 */
export async function getDashboardStats(): Promise<DashboardStats | null> {
  const ctx = await owner();
  if (!ctx) return null;
  const { supabase, userId } = ctx;

  try {
    const { data: progress } = await supabase
      .from("user_progress")
      .select("lesson_id, status, time_spent_seconds, updated_at")
      .eq("user_id", userId);

    const rows: ProgressRow[] = progress ?? [];

    const focusedSeconds = rows.reduce(
      (acc, row) => acc + (row.time_spent_seconds ?? 0),
      0,
    );
    const completed = rows.filter((row) => row.status === "completed");
    const lessonsCompleted = completed.length;

    // Resolve lesson titles + topics for every referenced lesson in one read.
    const lessonIds = Array.from(
      new Set(rows.map((row) => row.lesson_id).filter(Boolean)),
    );
    const lessons = new Map<string, LessonMeta>();
    if (lessonIds.length > 0) {
      const { data: lessonRows } = await supabase
        .from("lessons")
        .select("id, slug, title, topic_id")
        .in("id", lessonIds);
      for (const lesson of lessonRows ?? []) {
        lessons.set(lesson.id, {
          slug: lesson.slug,
          title: lesson.title,
          topicId: lesson.topic_id,
        });
      }
    }

    // Topics touched = distinct topics with at least one *completed* lesson.
    const topics = new Set<string>();
    for (const row of completed) {
      const topicId = lessons.get(row.lesson_id)?.topicId;
      if (topicId) topics.add(topicId);
    }

    // A calm streak from the studied activity days (UTC keys match the column).
    const { data: activity } = await supabase
      .from("activity_days")
      .select("day, studied")
      .eq("user_id", userId)
      .eq("studied", true);
    const studiedDays = (activity ?? []).map((row) => String(row.day).slice(0, 10));
    const streak = studyStreak(studiedDays, toDayKey(new Date()), 7);

    // The full published catalog in canonical order, to resolve the specific
    // next lesson for the Continue CTA (a deep link to one concrete lesson).
    const catalogTopics = await listTopicsWithLessons("math");
    const catalog = catalogTopics.flatMap((topic) =>
      topic.lessons.map((lesson) => ({
        id: lesson.id,
        slug: lesson.slug,
        title: lesson.title,
      })),
    );

    return {
      focusedSeconds,
      lessonsCompleted,
      topicsTouched: topics.size,
      streak,
      continue: resolveContinue(rows, lessons, catalog),
      preview: false,
    };
  } catch {
    return null;
  }
}

/**
 * The data behind the single calm "what to work on next" line. Kept separate
 * from {@link DashboardStats} (and the bundled demo) so the line is purely the
 * live, signed-in signal: it returns null offline / anonymous / when there is
 * nothing worth surfacing, and the page then renders nothing rather than nag.
 */
export interface NextFocus {
  /** How many review items are due now (problem-mapped). */
  dueCount: number;
  /** The dominant recent mistake type in lesson_attempts, or null. */
  dominantMistake: string | null;
  /** The lesson title of the most-due item, to name the nudge — null if unknown. */
  topic: string | null;
}

/**
 * Owner-only "what to work on next" signal: the count of due `review_items`, the
 * lesson to name first, and the dominant recent mistake type. Two short reads on
 * the caller's session client (owner-only RLS + explicit `user_id`); the
 * service-role key is never touched. Returns null when unconfigured / anonymous
 * or when there is nothing due and no recent slip — a calm, no-nag default.
 */
export async function getNextFocus(): Promise<NextFocus | null> {
  const ctx = await owner();
  if (!ctx) return null;
  const { supabase, userId } = ctx;

  try {
    const nowIso = new Date().toISOString();

    // Due review items — exact total count, plus the most-due one to name.
    const { data: due, count } = await supabase
      .from("review_items")
      .select("problem_id, due_at", { count: "exact" })
      .eq("user_id", userId)
      .lte("due_at", nowIso)
      .order("due_at", { ascending: true })
      .limit(1);
    const dueCount = count ?? due?.length ?? 0;

    // Name the most-due item by its lesson title (two quiet hops).
    let topic: string | null = null;
    const topProblemId = due?.[0]?.problem_id;
    if (topProblemId) {
      const { data: problem } = await supabase
        .from("problems")
        .select("lesson_id")
        .eq("id", topProblemId)
        .maybeSingle();
      if (problem?.lesson_id) {
        const { data: lesson } = await supabase
          .from("lessons")
          .select("title")
          .eq("id", problem.lesson_id)
          .maybeSingle();
        topic = lesson?.title ?? null;
      }
    }

    // Dominant recent mistake type = the mode of the last 20 wrong attempts.
    const { data: attempts } = await supabase
      .from("lesson_attempts")
      .select("mistake_type")
      .eq("user_id", userId)
      .eq("is_correct", false)
      .not("mistake_type", "is", null)
      .order("created_at", { ascending: false })
      .limit(20);
    const dominantMistake = modeOf((attempts ?? []).map((a) => a.mistake_type));

    if (dueCount === 0 && !dominantMistake) return null;
    return { dueCount, dominantMistake, topic };
  } catch {
    return null;
  }
}

/** The most frequent non-null string in a list, or null when there are none. */
function modeOf(values: (string | null)[]): string | null {
  const counts = new Map<string, number>();
  for (const v of values) {
    if (!v) continue;
    counts.set(v, (counts.get(v) ?? 0) + 1);
  }
  let best: string | null = null;
  let bestCount = 0;
  for (const [value, n] of counts) {
    if (n > bestCount) {
      best = value;
      bestCount = n;
    }
  }
  return best;
}
