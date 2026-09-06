import type { Json } from "@/lib/supabase/types";
import type { LocalReviewItem } from "@/features/stem/desk/localReview";

/**
 * Pure, server-free model for the active review drill.
 *
 * Kept dependency-free (only the `Json` type) so it can be unit-tested directly
 * and shared by the server page (which maps the owner's due rows) and the client
 * island (which only ever sees this already-formatted shape — never a Supabase
 * client or secret).
 */

/** One review item, formatted for the drill UI. */
export interface ReviewDrillItem {
  /** The `review_items` row id — the only handle the verdict action needs. */
  reviewItemId: string;
  problemId: string;
  /** The lesson this problem belongs to, for a calm "what to revisit" label. */
  lessonTitle: string | null;
  prompt: string;
  /** Human-readable correct answer for the self-check reveal, when resolvable. */
  answerText: string | null;
  explanation: string | null;
  /** Current SRS streak (drives the next interval after the verdict). */
  streak: number;
}

/**
 * Best-effort human-readable correct answer from a seeded problem's `choices` +
 * `answer` JSON. Handles the shapes the seed uses — multiple-choice
 * (`{ correct_index }` into `choices`) and numeric (`{ value }`) — plus a few
 * graceful fallbacks (short-answer `{ text }`, or a bare primitive). Pure and
 * total: never throws, returns null when nothing sensible can be shown (the UI
 * then leans on the explanation alone).
 */
export function toDrillItems(items: LocalReviewItem[]): ReviewDrillItem[] {
  return items.map((item) => ({
    reviewItemId: item.id,
    problemId: item.id,
    lessonTitle: item.lessonTitle || null,
    prompt: item.prompt,
    answerText: item.choices[item.correct] ?? null,
    explanation: item.explain || null,
    streak: item.streak,
  }));
}

/**
 * Prep Review shows Track A misses only — old Simplework catalog due items
 * stay behind Legacy, never as the Prep revisit queue.
 */
export function isPrepMiss(item: Pick<LocalReviewItem, "slug">): boolean {
  return item.slug.startsWith("prep-");
}

export function prepDueItems(items: LocalReviewItem[]): LocalReviewItem[] {
  return items.filter(isPrepMiss);
}

export function problemAnswerText(choices: Json | null, answer: Json | null): string | null {
  if (answer === null || answer === undefined) return null;

  if (typeof answer === "string") return answer.trim() || null;
  if (typeof answer === "number") return String(answer);
  if (typeof answer === "boolean") return answer ? "True" : "False";

  if (typeof answer === "object" && !Array.isArray(answer)) {
    const obj = answer as Record<string, Json | undefined>;

    // Multiple-choice: an index into the choices array.
    const idx = obj.correct_index;
    if (typeof idx === "number" && Array.isArray(choices)) {
      const choice = choices[idx];
      if (typeof choice === "string") return choice.trim() || null;
      if (typeof choice === "number" || typeof choice === "boolean") return String(choice);
    }

    // Numeric.
    if (typeof obj.value === "number") return String(obj.value);
    if (typeof obj.value === "string") return obj.value.trim() || null;

    // Short answer.
    if (typeof obj.text === "string") return obj.text.trim() || null;
  }

  return null;
}
