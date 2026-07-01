/**
 * Pure, transparent plan generation.
 *
 * Turns a set of topics (and an optional calibration recommendation) into an
 * ordered skill-map: a calm vertical path of math topics, each carrying a
 * single {@link PlanItemState}. The function is deliberately side-effect free
 * and dependency-light (a type-only import) so it runs identically in the
 * browser, on the server, and under the unit test — and so a screenshot-able
 * default path can be generated with no Supabase project at all.
 *
 * Framing rules baked into the logic itself:
 *   - Topics BEFORE the recommended start are 'available', never 'locked' —
 *     they are already-comfortable on-ramps the learner may revisit freely.
 *   - The recommended start is 'available' (the gently suggested next step).
 *   - Topics AFTER the recommendation are 'locked' — still reachable by a
 *     gentle skip-ahead, never a punishment.
 *   - With no (or an unknown) recommendation we fall back to the calmest
 *     default: the first topic 'available', the rest 'locked'.
 *
 * Generation only ever emits 'available' or 'locked'. The richer states
 * ('in_progress', 'done', 'skipped') are the product of later learner actions
 * (see {@link setPlanItemState}), not of the initial plan.
 */

import type { PlanItemState } from "@/lib/supabase/types";

/**
 * The canonical math progression. Every generated plan is ordered by this list
 * regardless of the order topics arrive in, so the path always reads the same
 * gentle way: number sense → fractions → percents → pre-algebra → algebra →
 * geometry → data & statistics.
 */
export const CANONICAL_MATH_TOPIC_ORDER = [
  "number-sense",
  "fractions",
  "percents",
  "pre-algebra",
  "algebra-basics",
  "geometry-basics",
  "data-statistics",
] as const;

/** A topic slug known to the canonical math progression. */
export type CanonicalMathTopicSlug = (typeof CANONICAL_MATH_TOPIC_ORDER)[number];

/** The minimal topic shape {@link buildPlan} needs: a slug and a display title. */
export interface PlanTopicInput {
  slug: string;
  title: string;
}

/** One node on the generated skill-map path. */
export interface PlanItem {
  topicSlug: string;
  title: string;
  state: PlanItemState;
}

/** Canonical rank of a slug, or +∞ for anything outside the known progression. */
function canonicalRank(slug: string): number {
  const index = CANONICAL_MATH_TOPIC_ORDER.indexOf(slug as CanonicalMathTopicSlug);
  return index === -1 ? Number.POSITIVE_INFINITY : index;
}

/**
 * Build an ordered skill-map from a set of topics and an optional recommended
 * starting topic.
 *
 * @param topics  The topics to place on the path. Order does not matter — the
 *                result is always sorted into {@link CANONICAL_MATH_TOPIC_ORDER}
 *                (any topic outside that list is kept, in input order, after the
 *                known ones, so nothing is ever silently dropped).
 * @param recommendedTopicSlug  The calibration's suggested starting line. When
 *                omitted, empty, or not present in `topics`, the plan falls back
 *                to "first available, rest locked".
 * @returns An ordered list of {@link PlanItem}; every item is either
 *          'available' (the recommendation and everything before it) or
 *          'locked' (everything after).
 */
export function buildPlan(
  topics: readonly PlanTopicInput[],
  recommendedTopicSlug?: string,
): PlanItem[] {
  // Stable, canonical ordering. De-duplicate by slug (first wins) so a noisy
  // input can never produce two nodes for the same topic.
  const seen = new Set<string>();
  const ordered = topics
    .filter((topic) => {
      if (seen.has(topic.slug)) return false;
      seen.add(topic.slug);
      return true;
    })
    .sort((a, b) => {
      const rank = canonicalRank(a.slug) - canonicalRank(b.slug);
      // Topics outside the canonical list share rank +∞; keep their input order
      // by falling back to a title compare for a deterministic result.
      return rank !== 0 ? rank : a.title.localeCompare(b.title);
    });

  // Where the path "opens": the recommendation if we can find it, otherwise the
  // very first topic. An unknown / missing recommendation is treated as "no
  // recommendation" — the calmest, never-locked-out default.
  const recommendedIndex = recommendedTopicSlug
    ? ordered.findIndex((topic) => topic.slug === recommendedTopicSlug)
    : -1;
  const startIndex = recommendedIndex >= 0 ? recommendedIndex : 0;

  return ordered.map((topic, index) => ({
    topicSlug: topic.slug,
    title: topic.title,
    // Everything up to and including the start is an available on-ramp; the
    // rest stays locked (reachable later via a gentle skip-ahead).
    state: index <= startIndex ? "available" : "locked",
  }));
}
