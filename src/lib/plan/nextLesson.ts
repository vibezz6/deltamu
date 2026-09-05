/**
 * Pure helpers for resolving "the next lesson to study".
 *
 * Shared by the dashboard Continue CTA so it deep-links to a concrete lesson.
 * Deliberately dependency free (no Supabase, no `server-only`) so it runs
 * identically live, offline, and under unit tests.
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
