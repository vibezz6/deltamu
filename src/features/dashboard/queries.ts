import "server-only";

import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { listSubjects, listTopicsWithLessons } from "@/lib/content/queries";
import { getPlayableLessons } from "@/features/stem/catalog";
import { studyStreak, toDayKey } from "./stats";
import type { DashboardStats } from "./types";
import {
  resolveContinue,
  type LessonMeta,
  type ProgressRow,
} from "./resolveContinue";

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

    // Full published catalog; resolveContinue slices to the last subject.
    const subjects = await listSubjects();
    const catalogTopics = (
      await Promise.all(subjects.map((subject) => listTopicsWithLessons(subject.slug)))
    ).flat();
    const catalog = catalogTopics.flatMap((topic) =>
      topic.lessons.map((lesson) => ({
        id: lesson.id,
        slug: lesson.slug,
        title: lesson.title,
      })),
    );
    const have = new Set(catalog.map((lesson) => lesson.slug));
    for (const lesson of getPlayableLessons()) {
      if (have.has(lesson.slug)) continue;
      catalog.push({ id: lesson.id, slug: lesson.slug, title: lesson.title });
    }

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
 * How many of the signed-in owner's `review_items` are due now. Zero when
 * unconfigured / anonymous so Continue can fall back to this-device review.
 * One count query on the session client (owner-only RLS + explicit `user_id`).
 */
export async function getDueReviewCount(): Promise<number> {
  const ctx = await owner();
  if (!ctx) return 0;
  const { supabase, userId } = ctx;

  try {
    const nowIso = new Date().toISOString();
    const { count } = await supabase
      .from("review_items")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .lte("due_at", nowIso);
    return count ?? 0;
  } catch {
    return 0;
  }
}
