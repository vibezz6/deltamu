import "server-only";

import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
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

/**
 * Choose the prominent "Continue" target from the owner's progress:
 *   - the most-recently-touched in-progress lesson → "Resume" that lesson
 *   - else, if anything is finished                → "Continue" via the plan
 *   - else (a clean slate)                         → "Start" the first lesson
 */
function resolveContinue(
  rows: ProgressRow[],
  lessons: Map<string, LessonMeta>,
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

  if (rows.some((row) => row.status === "completed")) {
    return {
      href: "/plan",
      label: "Choose your next lesson",
      context: "From your plan",
      kind: "next",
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

    return {
      focusedSeconds,
      lessonsCompleted,
      topicsTouched: topics.size,
      streak,
      continue: resolveContinue(rows, lessons),
      preview: false,
    };
  } catch {
    return null;
  }
}
