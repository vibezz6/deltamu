// Sharpen Session — builds a spaced, prioritized review queue from the learner's
// real logged mistakes. The STEM equivalent of a drill queue, but every item is
// a problem the learner actually got wrong. This is deliberate practice: working
// at the edge of your ability on your specific weaknesses (Ericsson).

import { getActiveStemMistakes, type StemMistake } from "@/lib/stemMistakes";

const DAY_MS = 24 * 60 * 60 * 1000;
/**
 * Expanding spaced-repetition ladder, indexed by streak. Each correct recall
 * pushes the next review further out — 1d → 3d → 7d → 16d — which is the actual
 * mechanism of durable memory (expanding retrieval practice). A flat cooldown is
 * just delayed massed practice; growing intervals force progressively harder,
 * more durable recall. Streak 0 (never right / just missed) returns the next day.
 */
const INTERVALS_MS = [1 * DAY_MS, 3 * DAY_MS, 7 * DAY_MS, 16 * DAY_MS];

/** Conceptual gaps hurt most; pacing slips least. Drives ordering. */
const TYPE_WEIGHT: Record<string, number> = {
  conceptual: 3,
  misunderstanding: 2.5,
  calculation: 2,
  attention: 2,
  "time-management": 1,
};

/**
 * Reorder a list so the same mistake type rarely repeats back-to-back.
 * This is interleaving (a top-tier evidence-based strategy): mixing problem types
 * forces the brain to discriminate which approach applies, building more durable,
 * transferable skill than blocked same-type practice.
 *
 * Algorithm: most-frequent-type-first spacing. At each step, among types that
 * still have items and differ from the previously placed type (when possible),
 * pick the type with the most remaining items; ties break toward priority order
 * (the order types first appear in the priority-sorted input). This minimizes
 * adjacent same-type pairs while keeping the highest-priority items early.
 */
export function interleaveByType<T extends { type: string }>(items: T[]): T[] {
  const groups = new Map<string, T[]>();
  const typeOrder: string[] = []; // first-seen = priority order
  for (const it of items) {
    if (!groups.has(it.type)) {
      groups.set(it.type, []);
      typeOrder.push(it.type);
    }
    groups.get(it.type)!.push(it);
  }
  const out: T[] = [];
  let prevType: string | null = null;
  while (out.length < items.length) {
    const remaining = typeOrder.filter((t) => groups.get(t)!.length > 0);
    const candidates = remaining.filter((t) => t !== prevType);
    const pickFrom = candidates.length > 0 ? candidates : remaining;
    // Most remaining wins; ties keep priority order (iterate in typeOrder, replace
    // only on strictly greater count).
    let best = pickFrom[0];
    for (const t of pickFrom) {
      if (groups.get(t)!.length > groups.get(best)!.length) best = t;
    }
    out.push(groups.get(best)!.shift()!);
    prevType = best;
  }
  return out;
}

export function buildSharpenSession(
  max = 5,
  now = Date.now(),
  s?: Storage,
): StemMistake[] {
  const due = getActiveStemMistakes(s).filter((m) => {
    if (!m.lastReviewedAt) return true; // never reviewed → due immediately
    const interval = INTERVALS_MS[Math.min(m.streak, INTERVALS_MS.length - 1)];
    return now - m.lastReviewedAt >= interval;
  });
  const prioritized = due
    .map((m) => ({
      m,
      score:
        (TYPE_WEIGHT[m.type] ?? 1) * 10 + // weakness type priority
        (now - m.createdAt) / (1000 * 60 * 60 * 24) + // age in days (older first)
        (m.streak === 0 ? 5 : 0), // never-correct urgency
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((x) => x.m);
  // Interleave the selected set so the learner discriminates between approaches.
  return interleaveByType(prioritized);
}

export function hasSharpenWork(s?: Storage): boolean {
  return buildSharpenSession(1, Date.now(), s).length > 0;
}
