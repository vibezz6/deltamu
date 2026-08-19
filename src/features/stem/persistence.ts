import "server-only";

import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Json } from "@/lib/supabase/types";
import { nextScheduleAfterMiss } from "@/features/stem/srs";
import { parseCursor, type DeskCursor } from "@/features/stem/desk/cursor";
import type { LessonCompletion } from "@/features/stem/desk/types";

export interface PersistResult {
  /** True only when rows were written to Supabase. */
  persisted: boolean;
  /** Why nothing was written (for logging / debugging). */
  reason?: "unconfigured" | "anonymous" | "no-lesson";
  counts?: { progress: number; attempts: number; reviews: number };
}

export interface StartResult {
  persisted: boolean;
  reason?: "unconfigured" | "anonymous" | "no-lesson" | "already-completed";
}

/**
 * Load the signed-in owner's in-session desk cursor for a lesson.
 * Null when unconfigured, anonymous, completed, missing, or malformed.
 */
export async function loadLessonCursor(slug: string): Promise<DeskCursor | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data: lesson } = await supabase
      .from("lessons")
      .select("id")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();
    if (!lesson) return null;

    const { data: row } = await supabase
      .from("user_progress")
      .select("cursor, status")
      .eq("user_id", user.id)
      .eq("lesson_id", lesson.id)
      .maybeSingle();
    if (!row || row.status === "completed") return null;
    return parseCursor(row.cursor, slug);
  } catch {
    return null;
  }
}

/**
 * Save (or clear) the desk cursor on a started progress row.
 * Never writes onto a completed lesson. Safe no-op offline / anonymous.
 * A missing `cursor` column (migration not applied) is swallowed.
 */
export async function persistLessonCursor(
  slug: string,
  cursor: DeskCursor | null,
): Promise<StartResult> {
  if (!isSupabaseConfigured()) return { persisted: false, reason: "unconfigured" };

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { persisted: false, reason: "anonymous" };

    const { data: lesson } = await supabase
      .from("lessons")
      .select("id")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();
    if (!lesson) return { persisted: false, reason: "no-lesson" };

    const { data: existing } = await supabase
      .from("user_progress")
      .select("id, status, started_at")
      .eq("user_id", user.id)
      .eq("lesson_id", lesson.id)
      .maybeSingle();

    if (existing?.status === "completed") {
      return { persisted: false, reason: "already-completed" };
    }

    const parsed = cursor ? parseCursor(cursor, slug) : null;
    const payload = (parsed ?? null) as Json | null;

    if (existing) {
      const { error } = await supabase
        .from("user_progress")
        .update({ cursor: payload })
        .eq("id", existing.id)
        .eq("user_id", user.id);
      return { persisted: !error };
    }

    const { error } = await supabase.from("user_progress").insert({
      user_id: user.id,
      lesson_id: lesson.id,
      status: "started",
      started_at: new Date().toISOString(),
      cursor: payload,
    });
    return { persisted: !error };
  } catch {
    return { persisted: false };
  }
}

/**
 * Mark a lesson STARTED for the signed-in owner — the write side of the
 * dashboard's "Resume — pick up where you left off" CTA (resolveContinue
 * surfaces the most-recently-touched `status='started'` row, sorted by
 * `updated_at`). Same contract as {@link persistLessonCompletion}: a quiet,
 * owner-only write via the session client under RLS, and a safe no-op when
 * Supabase is unconfigured or nobody is signed in.
 *
 * A completed lesson is never downgraded by a retake — the completed row
 * stays untouched.
 */
export async function persistLessonStarted(slug: string): Promise<StartResult> {
  if (!isSupabaseConfigured()) return { persisted: false, reason: "unconfigured" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { persisted: false, reason: "anonymous" };

  const { data: lesson } = await supabase
    .from("lessons")
    .select("id")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (!lesson) return { persisted: false, reason: "no-lesson" };

  const { data: existing } = await supabase
    .from("user_progress")
    .select("id, status, started_at")
    .eq("user_id", user.id)
    .eq("lesson_id", lesson.id)
    .maybeSingle();

  if (existing?.status === "completed") {
    return { persisted: false, reason: "already-completed" };
  }

  if (existing) {
    // Touch the row (updated_at bumps via the set_updated_at trigger) so the
    // Resume CTA's most-recently-touched sort stays fresh.
    const { error } = await supabase
      .from("user_progress")
      .update({
        status: "started",
        started_at: existing.started_at ?? new Date().toISOString(),
      })
      .eq("id", existing.id)
      .eq("user_id", user.id);
    return { persisted: !error };
  }

  const { error } = await supabase.from("user_progress").insert({
    user_id: user.id,
    lesson_id: lesson.id,
    status: "started",
    started_at: new Date().toISOString(),
  });
  return { persisted: !error };
}

/**
 * Persist a completed deep-work lesson — plug-in-ready, owner-only, safe no-op
 * offline.
 *
 * Behaviour:
 * - Unconfigured Supabase (no env) OR no signed-in user → no-op (the loop still
 *   completes locally from bundled content). Returns `{ persisted: false }`.
 * - Configured + signed-in → using the user's session client (anon key + cookies),
 *   so every write is constrained by the owner-only RLS policies (auth.uid() =
 *   user_id). The service-role key is never touched here.
 *     · user_progress  → upsert {status:'completed', score, time_spent_seconds, completed_at}
 *     · lesson_attempts → one row per answered Prove-It problem
 *     · review_items   → schedule (expanding SRS ladder) for each MISSED problem,
 *                        using the learner's Lock-in verdict: "Got it now" advances
 *                        the ladder (clamped below mastery — only correct recalls
 *                        in /review master an item out of the queue), "Still
 *                        shaky" (the default) resets to due-tomorrow.
 *
 * Prove-It answers are mapped to the lesson's seeded `problems` by order
 * (proveItIndex → the i-th published problem). Attempts/reviews are only written
 * for indices that resolve to a real problem row, so a count mismatch between
 * bundled content and seeded problems can never violate a foreign key. Review
 * scheduling is PROBLEM-MAPPED only — free-form in-session reps never reach here.
 */
export async function persistLessonCompletion(
  slug: string,
  completion: LessonCompletion,
): Promise<PersistResult> {
  if (!isSupabaseConfigured()) return { persisted: false, reason: "unconfigured" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { persisted: false, reason: "anonymous" };

  // Resolve the published lesson by slug.
  const { data: lesson } = await supabase
    .from("lessons")
    .select("id")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (!lesson) return { persisted: false, reason: "no-lesson" };

  const lessonId = lesson.id;
  const now = new Date();
  const startedAt = new Date(now.getTime() - completion.timeSpentSeconds * 1000);

  // ── 1) user_progress (one row per user+lesson) ──
  const { error: progressError } = await supabase.from("user_progress").upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      status: "completed",
      score: completion.scorePercent,
      time_spent_seconds: completion.timeSpentSeconds,
      started_at: startedAt.toISOString(),
      completed_at: now.toISOString(),
    },
    { onConflict: "user_id,lesson_id" },
  );
  const progressCount = progressError ? 0 : 1;

  // Best-effort: drop the in-session cursor so Resume doesn't reopen a finished desk.
  // Separate from the upsert so a missing `cursor` column can't fail the completion write.
  if (!progressError) {
    await supabase
      .from("user_progress")
      .update({ cursor: null })
      .eq("user_id", user.id)
      .eq("lesson_id", lessonId);
  }

  // ── activity_days: mark today studied so the calm dashboard streak is live
  // (it was never written, so the streak was permanently zero). Best-effort +
  // owner-scoped (RLS); the streak only needs studied=true. minutes is a bonus.
  await supabase.from("activity_days").upsert(
    {
      user_id: user.id,
      day: now.toISOString().slice(0, 10),
      studied: true,
      minutes: Math.max(1, Math.round(completion.timeSpentSeconds / 60)),
    },
    { onConflict: "user_id,day" },
  );

  // ── Resolve the lesson's problems (ordered) for attempt + review mapping ──
  const { data: problems } = await supabase
    .from("problems")
    .select("id, sort_order")
    .eq("lesson_id", lessonId)
    .order("sort_order", { ascending: true });

  const orderedProblemIds = (problems ?? []).map((p) => p.id);

  let attemptsCount = 0;
  let reviewsCount = 0;

  if (orderedProblemIds.length > 0 && completion.attempts.length > 0) {
    // ── 2) lesson_attempts (one per answered Prove-It that maps to a problem) ──
    const attemptRows = completion.attempts
      .map((a) => {
        const problemId = orderedProblemIds[a.proveItIndex];
        if (!problemId) return null;
        return {
          user_id: user.id,
          lesson_id: lessonId,
          problem_id: problemId,
          is_correct: a.isCorrect,
          selected: { index: a.selected, confidence: a.confidence },
          attempt_no: 1,
          mistake_type: a.isCorrect ? null : a.mistakeType,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    if (attemptRows.length > 0) {
      const { error: attemptsError } = await supabase.from("lesson_attempts").insert(attemptRows);
      if (!attemptsError) attemptsCount = attemptRows.length;
    }

    // ── 3) review_items — schedule each MISSED problem on the SRS ladder, using
    // the learner's Lock-in verdict. PROBLEM-MAPPED only: a miss is scheduled
    // solely by its seeded problem id (orderedProblemIds[proveItIndex]); the
    // session's free-form reps never create review rows.
    const missedAttempts = completion.attempts.filter((a) => !a.isCorrect);

    for (const attempt of missedAttempts) {
      const problemId = orderedProblemIds[attempt.proveItIndex];
      if (!problemId) continue;

      // "Got it now" advances the ladder; "Still shaky" (and the unanswered
      // default) resets to the shortest interval (due tomorrow).
      const understood = attempt.understood === true;

      // If a review row already exists for this problem, advance from its prior
      // streak; otherwise start fresh.
      const { data: existing } = await supabase
        .from("review_items")
        .select("id, streak")
        .eq("user_id", user.id)
        .eq("problem_id", problemId)
        .maybeSingle();

      // A miss can never master an item out of the queue — mastery is earned
      // only by correct recalls in /review — so the schedule always lands on
      // the ladder and the row is always written.
      const schedule = nextScheduleAfterMiss(existing?.streak ?? 0, understood, now.getTime());

      if (existing) {
        const { error } = await supabase
          .from("review_items")
          .update({
            due_at: new Date(schedule.dueAt).toISOString(),
            interval_days: schedule.intervalDays,
            streak: schedule.streak,
            last_reviewed_at: now.toISOString(),
          })
          .eq("id", existing.id)
          .eq("user_id", user.id);
        if (!error) reviewsCount++;
      } else {
        const { error } = await supabase.from("review_items").insert({
          user_id: user.id,
          problem_id: problemId,
          due_at: new Date(schedule.dueAt).toISOString(),
          interval_days: schedule.intervalDays,
          streak: schedule.streak,
          last_reviewed_at: now.toISOString(),
        });
        if (!error) reviewsCount++;
      }
    }
  }

  return {
    persisted: true,
    counts: { progress: progressCount, attempts: attemptsCount, reviews: reviewsCount },
  };
}
