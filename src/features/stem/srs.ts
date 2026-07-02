// Spaced-repetition scheduling — ported from the Vite app's sharpenSession /
// stemMistakes SRS logic (v1.0.0-vite). Pure, dependency-free, so it can be used
// on the server (when scheduling review_items) and unit-tested directly.
//
// The expanding ladder, indexed by streak, pushes each correct recall further
// out — 1d → 3d → 7d → 16d — which is the actual mechanism of durable memory
// (expanding retrieval practice). A miss resets the streak to the shortest
// interval. Four correct spaced recalls master an item (it then leaves the
// active queue).

const DAY_MS = 24 * 60 * 60 * 1000;

/** Expanding spaced-repetition ladder (days), indexed by streak. */
export const INTERVAL_DAYS = [1, 3, 7, 16] as const;

/** Streak at which an item is considered mastered and leaves the active queue. */
export const MASTERY_STREAK = 4;

export type StemMistakeType =
  | "conceptual"
  | "calculation"
  | "attention"
  | "time-management"
  | "misunderstanding";

/** Interval (in days) for a given streak — clamped to the top of the ladder. */
export function intervalDaysForStreak(streak: number): number {
  const i = Math.min(Math.max(streak, 0), INTERVAL_DAYS.length - 1);
  return INTERVAL_DAYS[i];
}

export interface ReviewSchedule {
  /** New streak after this attempt. */
  streak: number;
  /** Days until the item is due again. */
  intervalDays: number;
  /** Absolute due time (ms epoch). */
  dueAt: number;
  /** Has this item reached mastery (and should leave the active queue)? */
  mastered: boolean;
}

/**
 * Compute the next review schedule for an item after an attempt.
 * Correct → streak++ (MASTERY_STREAK in a row = mastered).
 * Wrong → streak resets to 0 (back to the shortest interval, due tomorrow).
 */
export function nextSchedule(
  priorStreak: number,
  correct: boolean,
  now: number = Date.now(),
): ReviewSchedule {
  const streak = correct ? priorStreak + 1 : 0;
  const intervalDays = intervalDaysForStreak(streak);
  return {
    streak,
    intervalDays,
    dueAt: now + intervalDays * DAY_MS,
    mastered: streak >= MASTERY_STREAK,
  };
}

/**
 * Schedule after a PROVE-IT MISS, tempered by the learner's Lock-in verdict.
 *
 * "Got it now" advances the ladder like a correct recall — but a miss can
 * never MASTER an item out of the queue: mastery is earned only by correct
 * recalls during /review. At the top of the ladder the item is clamped to the
 * longest interval and must still be recalled correctly once more to leave
 * the queue. "Still shaky" (and the unanswered default) resets to due-tomorrow.
 */
export function nextScheduleAfterMiss(
  priorStreak: number,
  understood: boolean,
  now: number = Date.now(),
): ReviewSchedule {
  const schedule = nextSchedule(priorStreak, understood, now);
  if (!schedule.mastered) return schedule;
  const streak = MASTERY_STREAK - 1;
  const intervalDays = intervalDaysForStreak(streak);
  return { streak, intervalDays, dueAt: now + intervalDays * DAY_MS, mastered: false };
}

/**
 * Best-effort classification of a missed problem into a mistake type from its
 * text. Mirrors the heuristic the Vite player used so review_items carry the
 * same coaching signal. Defaults to "calculation".
 */
export function inferMistakeType(note?: string): StemMistakeType {
  if (!note) return "calculation";
  const n = note.toLowerCase();
  if (n.includes("sign") || n.includes("negative") || n.includes("absolute") || n.includes("subtract")) return "attention";
  if (n.includes("order") || n.includes("pemdas") || n.includes("sequence") || n.includes("step-by-step")) return "calculation";
  if (n.includes("understand") || n.includes("concept") || n.includes("meaning") || n.includes("why")) return "conceptual";
  if (n.includes("read") || n.includes("misread") || n.includes("condition") || n.includes("careful") || n.includes("convert")) return "misunderstanding";
  return "calculation";
}

/**
 * A calm, friendly phrase for a mistake type — the coaching half of the "what to
 * work on next" nudge (shared by the dashboard and the Lock-in line). Returns
 * null for an unknown / absent type so callers render nothing rather than a raw
 * enum. Deliberately gentle: it points at a habit, it never scolds.
 */
export function mistakeTypeLabel(type: string | null | undefined): string | null {
  switch (type) {
    case "attention":
      return "watch the signs";
    case "calculation":
      return "work step by step";
    case "conceptual":
      return "revisit the core idea";
    case "misunderstanding":
      return "read each question twice";
    case "time-management":
      return "ease the pace";
    default:
      return null;
  }
}

/** Inputs for the single calm "what to work on next" line. */
export interface NextFocusInput {
  /** How many items are worth a second look (due now, or just-missed this session). */
  dueCount: number;
  /** The dominant recent mistake type (text), or null. */
  dominantMistake: string | null;
  /** A specific lesson/topic to name, when known (otherwise a calm count is used). */
  topic?: string | null;
}

/**
 * ONE truthful, non-nagging "what to work on next" line — or null when there is
 * nothing worth surfacing (caught up, no signal). Pure + deterministic so it
 * reads identically on the dashboard and at Lock-in and is unit-testable. No
 * gamification: it points, it does not pressure.
 */
export function nextFocusLabel(focus: NextFocusInput | null): string | null {
  if (!focus) return null;
  const { dueCount, dominantMistake, topic } = focus;
  const watch = mistakeTypeLabel(dominantMistake);
  const tail = watch ? ` — ${watch}` : "";

  if (dueCount > 0) {
    const named = topic?.trim();
    if (named) return `Next: revisit ${named}${tail}.`;
    const things = dueCount === 1 ? "1 thing" : `${dueCount} things`;
    return `Next: ${things} worth a second look${tail}.`;
  }
  if (watch) return `Next: ${watch} on your next pass.`;
  return null;
}
