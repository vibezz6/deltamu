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

/** `/learn/<slug>` when a slug resolves, else the generic `/learn` catalog. */
export function lessonHref(slug: string | null | undefined): string {
  return slug ? `/learn/${slug}` : "/learn";
}
