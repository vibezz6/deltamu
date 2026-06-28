// Self-report integrity helpers for the deep-work player.
//
// The lesson player asks the learner to self-report ("Matched/Missed",
// "Got it/Review") after working a problem on paper. Each such report must be
// recorded EXACTLY ONCE: re-clicking a verdict (the player previously let you
// click "Missed" unlimited times) would re-fire recordAttempt and re-queue the
// same miss, corrupting accuracy and the spaced-repetition schedule.
//
// These helpers keep that integrity logic pure + dependency-free so it can be
// unit-tested directly and reused across the guided / you-try / reps handlers,
// mirroring the style of `repsFlow.ts` and `lessonGates.ts`.

import { practicePrompt, type PracticeItem } from "@/features/stem/sampleLessons";

/**
 * Stable identity for a missed item, used to dedupe the session's "mistake
 * memory" reps queue. `PracticeItem` carries no id, so we key on its canonical
 * prompt (trimmed + lowercased) — the same text the learner sees.
 */
export function missKey(item: PracticeItem): string {
  return practicePrompt(item).trim().toLowerCase();
}

/**
 * Append `next` to the miss queue only when an equivalent miss isn't already
 * queued. Returns the SAME array reference when it's a duplicate, so callers
 * (and React state setters) can rely on identity to skip needless updates.
 */
export function dedupeMiss(items: PracticeItem[], next: PracticeItem): PracticeItem[] {
  const key = missKey(next);
  return items.some((it) => missKey(it) === key) ? items : [...items, next];
}

/**
 * True once a verdict has been recorded for `index` in a verdict store — the
 * guard the self-report handlers use to lock after the first click. Mirrors the
 * already-correct `qcSelected !== null` / `quizRevealed[qi]` guards.
 */
export function isLocked<T>(store: Record<number, T>, index: number): boolean {
  return Object.prototype.hasOwnProperty.call(store, index) && store[index] !== undefined;
}
