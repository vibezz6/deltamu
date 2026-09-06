import { PREP_TRACK_A, getPrepSittingBySlug } from "@/features/stem/prep";

/**
 * Learning outline — orientation before the desk, never a fifth rail step.
 *
 * Derived from the same King-defined sitting (Goal = concept, Why = hook,
 * three preview beats = title + takeaway only). It carries no Try solutions,
 * no Check choices, no answers — the desk queue (Idea -> Worked -> Try ->
 * Check) is the only place learning is assessed.
 */

export interface OutlineBeat {
  title: string;
  takeaway: string;
}

export interface SittingOutlineData {
  n: string;
  slug: string;
  title: string;
  goal: string;
  why: string;
  beats: [OutlineBeat, OutlineBeat, OutlineBeat];
}

export function getOutline(slug: string): SittingOutlineData | null {
  const entry = PREP_TRACK_A.find((row) => row.slug === slug);
  const lesson = getPrepSittingBySlug(slug);
  if (!entry || !lesson) return null;
  const teach = lesson.teach ?? [];
  if (teach.length !== 3) return null;
  const beats = teach.map((beat) => ({
    title: beat.title,
    takeaway: beat.takeaway ?? "",
  }));
  if (beats.some((beat) => !beat.title || !beat.takeaway)) return null;
  if (!lesson.concept || !lesson.hook) return null;
  return {
    n: entry.n,
    slug,
    title: entry.title,
    goal: lesson.concept,
    why: lesson.hook,
    beats: beats as [OutlineBeat, OutlineBeat, OutlineBeat],
  };
}

export function hasOutline(slug: string): boolean {
  return getOutline(slug) !== null;
}
