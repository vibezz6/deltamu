/**
 * Pure helpers for resolving "the next lesson to study".
 *
 * Shared by the dashboard Continue CTA and the plan SkillMap so both deep-link
 * to a concrete lesson instead of the generic catalog. Deliberately dependency
 * free (no Supabase, no `server-only`) so it runs identically live, offline,
 * and under unit tests.
 */

/** The minimum a lesson needs to be sequenced + linked. */
export interface SequencedLesson {
  slug: string;
}

/**
 * The first lesson in canonical order the learner has NOT completed, or null
 * when the list is empty or every lesson is already complete. `completed` is a
 * set of completed lesson slugs.
 */
export function nextUnfinishedLesson<T extends SequencedLesson>(
  ordered: readonly T[],
  completed: ReadonlySet<string>,
): T | null {
  for (const lesson of ordered) {
    if (!completed.has(lesson.slug)) return lesson;
  }
  return null;
}

/**
 * The deep-link "entry" lesson slug for a topic node: its first unfinished
 * lesson, or — when the topic is fully complete (or untracked) — its first
 * lesson, so a node always points at a concrete lesson. Null only when the
 * topic has no lessons (caller falls back to the generic catalog).
 */
export function topicEntryLessonSlug(
  topicLessonsInOrder: readonly SequencedLesson[],
  completed: ReadonlySet<string>,
): string | null {
  if (topicLessonsInOrder.length === 0) return null;
  const next = nextUnfinishedLesson(topicLessonsInOrder, completed);
  return (next ?? topicLessonsInOrder[0]).slug;
}

/** The lesson immediately after `currentSlug` in catalog order, or null. */
export function nextLessonAfter<T extends SequencedLesson>(
  ordered: readonly T[],
  currentSlug: string,
): T | null {
  const i = ordered.findIndex((lesson) => lesson.slug === currentSlug);
  if (i < 0 || i >= ordered.length - 1) return null;
  return ordered[i + 1];
}

/**
 * Next lesson after `slug`. When a live catalog is available and contains the
 * slug, walk that list (end of catalog → null). Otherwise walk `fallback`
 * (bundled samples) so unsigned/offline still has a playable Next.
 */
export function nextPlayableLesson<T extends SequencedLesson>(
  slug: string,
  catalog: readonly T[] | null | undefined,
  fallback: readonly T[],
): T | null {
  if (catalog && catalog.length > 0) {
    const i = catalog.findIndex((lesson) => lesson.slug === slug);
    if (i >= 0) return i < catalog.length - 1 ? catalog[i + 1] : null;
  }
  return nextLessonAfter(fallback, slug);
}

/** `/learn/<slug>` when a slug resolves, else the generic `/learn` catalog. */
export function lessonHref(slug: string | null | undefined): string {
  return slug ? `/learn/${slug}` : "/learn";
}

/** A topic's plan state (mirrors the `plan_items.state` union, kept local so
 *  this module stays dependency-free). */
export type TopicState = "locked" | "available" | "in_progress" | "done" | "skipped";

/**
 * Derive a topic's LIVE state from actual progress, overriding the persisted
 * plan state once the learner has made progress: every lesson done → "done",
 * some done → "in_progress", otherwise keep the persisted state (the initial
 * available / locked from calibration). Pure + deterministic — the plan reflects
 * completion instead of freezing at creation.
 */
export function deriveTopicState(
  persisted: TopicState,
  completed: number,
  total: number,
): TopicState {
  if (total > 0 && completed >= total) return "done";
  if (completed > 0) return "in_progress";
  return persisted;
}
