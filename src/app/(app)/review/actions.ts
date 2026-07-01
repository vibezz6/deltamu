"use server";

import { revalidatePath } from "next/cache";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { nextSchedule } from "@/features/stem/srs";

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
 * Record a learner's verdict on a due review item and reschedule it on the SRS
 * ladder.
 *
 * - "Understood" → `nextSchedule(prior, true)`: streak++, the interval pushes out
 *   (1 → 3 → 7 → 16 days); MASTERY_STREAK in a row masters it and it leaves the
 *   active queue (the row is deleted — there is no `mastered` column).
 * - "Still shaky" → `nextSchedule(prior, false)`: streak resets to 0, due tomorrow.
 *
 * Owner-only and problem-mapped by construction: it only ever touches a
 * pre-existing `review_items` row keyed by id AND `user_id`, through the
 * caller's session client (owner-only RLS; the explicit `user_id` filter is
 * defence-in-depth). A safe, throw-free no-op when Supabase is unconfigured or
 * nobody is signed in; the service-role key is never touched.
 */
export async function recordReviewVerdict(
  reviewItemId: string,
  understood: boolean,
): Promise<{ ok: boolean; mastered?: boolean }> {
  const ctx = await owner();
  if (!ctx) return { ok: false };

  try {
    const { supabase, userId } = ctx;

    const { data: item } = await supabase
      .from("review_items")
      .select("id, streak")
      .eq("id", reviewItemId)
      .eq("user_id", userId)
      .maybeSingle();
    if (!item) return { ok: false };

    // Mark today studied so review-only days still count toward the calm streak.
    // Best-effort: Supabase returns { error } rather than throwing, so a failure
    // here never fails the verdict itself.
    await supabase.from("activity_days").upsert(
      { user_id: userId, day: new Date().toISOString().slice(0, 10), studied: true },
      { onConflict: "user_id,day" },
    );

    const schedule = nextSchedule(item.streak ?? 0, understood, Date.now());

    if (schedule.mastered) {
      // No `mastered` column — a mastered item simply leaves the active queue.
      const { error } = await supabase
        .from("review_items")
        .delete()
        .eq("id", item.id)
        .eq("user_id", userId);
      if (error) return { ok: false };
      revalidateReview();
      return { ok: true, mastered: true };
    }

    const { error } = await supabase
      .from("review_items")
      .update({
        due_at: new Date(schedule.dueAt).toISOString(),
        interval_days: schedule.intervalDays,
        streak: schedule.streak,
        last_reviewed_at: new Date().toISOString(),
      })
      .eq("id", item.id)
      .eq("user_id", userId);
    if (error) return { ok: false };

    revalidateReview();
    return { ok: true, mastered: false };
  } catch {
    return { ok: false };
  }
}

/** Refresh the surfaces that read review_items so counts stay honest. */
function revalidateReview() {
  revalidatePath("/review");
  revalidatePath("/dashboard");
  revalidatePath("/notes");
}
