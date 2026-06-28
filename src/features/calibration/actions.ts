"use server";

import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/types";
import type { CalibrationResult } from "@/lib/calibration/result";

/**
 * What the client hands back when a calibration run completes. Mirrors the
 * shape captured in {@link CalibrationRunner}; `selectedIndex === null` means
 * the question was skipped.
 */
export interface PersistResponse {
  questionId: string;
  topicSlug: string;
  selectedIndex: number | null;
  correct: boolean;
}

export interface PersistCalibrationInput {
  result: CalibrationResult;
  responses: PersistResponse[];
}

export interface PersistCalibrationOutcome {
  persisted: boolean;
}

/**
 * Persist a completed calibration run for the signed-in owner.
 *
 * SAFE BY DESIGN — this is always a quiet no-op unless BOTH:
 *   - Supabase is configured (`isSupabaseConfigured()`), and
 *   - there is a signed-in user.
 *
 * In every other case (unconfigured project, anonymous visitor, or any write
 * error) it returns `{ persisted: false }` without throwing, so the local
 * calibration flow always completes and stays screenshot-able offline.
 *
 * When it can persist, it writes (owner-only via RLS):
 *   - one `placement_sessions` row: status 'completed', `completed_at`, and the
 *     computed recommendation in `result` (jsonb).
 *   - one `placement_responses` row per ANSWERED question. These are placeholder
 *     calibration questions rather than seeded `problems`, so `problem_id` is
 *     left null and the question identity + selection live in `selected` (jsonb).
 */
export async function persistCalibrationAction(
  input: PersistCalibrationInput,
): Promise<PersistCalibrationOutcome> {
  if (!isSupabaseConfigured()) return { persisted: false };

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { persisted: false };

    const { data: session, error: sessionError } = await supabase
      .from("placement_sessions")
      .insert({
        user_id: user.id,
        status: "completed",
        completed_at: new Date().toISOString(),
        result: input.result as unknown as Json,
      })
      .select("id")
      .single();

    if (sessionError || !session) return { persisted: false };

    const answered = input.responses.filter((r) => r.selectedIndex !== null);
    if (answered.length > 0) {
      const rows = answered.map((r) => ({
        user_id: user.id,
        session_id: session.id,
        // Placeholder questions aren't seeded problems → no FK to attach yet.
        problem_id: null,
        is_correct: r.correct,
        selected: {
          questionId: r.questionId,
          topicSlug: r.topicSlug,
          selectedIndex: r.selectedIndex,
        } as Json,
      }));

      const { error: responsesError } = await supabase
        .from("placement_responses")
        .insert(rows);

      if (responsesError) return { persisted: false };
    }

    return { persisted: true };
  } catch {
    // Never let a persistence hiccup break the calm completion of the flow.
    return { persisted: false };
  }
}
