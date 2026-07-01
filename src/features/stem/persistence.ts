import "server-only";

import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { nextSchedule } from "@/features/stem/srs";
import type { LessonCompletion } from "@/features/stem/useLessonMachine";

export interface PersistResult {
  /** True only when rows were written to Supabase. */
  persisted: boolean;
  /** Why nothing was written (for logging / debugging). */
  reason?: "unconfigured" | "anonymous" | "no-lesson";
  counts?: { progress: number; attempts: number; reviews: number };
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
 *                        the streak (4-in-a-row masters it and leaves the queue),
 *                        "Still shaky" (the default) resets to due-tomorrow.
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

      const schedule = nextSchedule(existing?.streak ?? 0, understood, now.getTime());

      // Mastered (MASTERY_STREAK correct recalls in a row) → leave the active
      // queue. There is no `mastered` column, so we drop any existing row and
      // never insert a new one.
      if (schedule.mastered) {
        if (existing) {
          const { error } = await supabase
            .from("review_items")
            .delete()
            .eq("id", existing.id)
            .eq("user_id", user.id);
          if (!error) reviewsCount++;
        }
        continue;
      }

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
