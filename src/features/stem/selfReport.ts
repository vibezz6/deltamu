// Self-report integrity helpers for the desk.
//
// A paper miss is identified by its prompt so a sitting can insert at most
// one repair for the same item. Pure + dependency-free so compileQueue and
// tests share the same key.

import { practicePrompt, type PracticeItem } from "@/features/stem/sampleLessons";

/**
 * Stable identity for a missed item. `PracticeItem` carries no id, so we key
 * on its canonical prompt (trimmed + lowercased) — the same text the learner
 * sees.
 */
export function missKey(item: PracticeItem): string {
  return practicePrompt(item).trim().toLowerCase();
}
