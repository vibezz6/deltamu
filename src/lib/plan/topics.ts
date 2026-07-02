/**
 * Bundled default math topic catalog.
 *
 * The seven seeded math topics, in canonical order, with their published-lesson
 * counts mirrored from `supabase/migrations/0004_seed_math.sql`. This is the
 * screenshot-able fallback the {@link buildPlan} skill-map renders from when no
 * Supabase project is connected (or before the seed is applied), so `/plan`
 * always shows a real topic path offline.
 *
 * Once a project is connected and seeded, the live plan is driven by the
 * `plans` / `plan_items` tables instead and these counts are read from the
 * `lessons` table directly — this list is only the offline stand-in.
 */

import { CANONICAL_MATH_TOPIC_ORDER } from "./generate";

interface TopicMeta {
  title: string;
  /**
   * The topic's published lessons, in canonical (seeded sort_order) order —
   * slugs mirrored from supabase/migrations/0004_seed_math.sql. The lesson
   * count is derived from this list so the two can never drift.
   */
  lessons: string[];
}

/** Titles + ordered lesson slugs mirrored from the math seed migration. */
const MATH_TOPIC_META: Record<(typeof CANONICAL_MATH_TOPIC_ORDER)[number], TopicMeta> = {
  "number-sense": {
    title: "Number Sense",
    lessons: ["integers-absolute-value", "number-line-negatives", "factors-multiples", "multiply-divide-integers", "adding-subtracting-integers", "prime-factorization"],
  },
  fractions: {
    title: "Fractions",
    lessons: ["fractions-basics", "fraction-operations", "adding-fractions", "mixed-numbers", "comparing-fractions"],
  },
  percents: {
    title: "Percents",
    lessons: ["decimals-rounding", "percents-ratios", "decimal-operations", "percent-change", "rates-unit-rates", "solving-proportions"],
  },
  "pre-algebra": {
    title: "Pre-Algebra",
    lessons: ["order-of-operations", "exponents-powers", "square-roots", "scientific-notation", "negative-exponents"],
  },
  "algebra-basics": {
    title: "Algebra Basics",
    lessons: ["expressions-variables", "solving-equations", "two-step-equations", "combining-like-terms", "distributive-property", "one-step-inequalities", "intro-to-functions"],
  },
  "geometry-basics": {
    title: "Geometry Basics",
    lessons: ["perimeter-area", "angles-lines", "circles", "triangles-angle-sum", "coordinate-plane", "volume-prisms", "pythagorean-theorem", "similar-triangles"],
  },
  "data-statistics": {
    title: "Data & Statistics",
    lessons: ["mean-median-mode", "range-and-spread", "probability-basics", "choosing-average", "histograms"],
  },
};

export interface DefaultMathTopic {
  slug: string;
  title: string;
  /** Count of published lessons seeded for the topic. */
  lessonCount: number;
  /** Ordered published-lesson slugs for the topic (offline deep-linking). */
  lessons: string[];
}

/** The seven math topics, in canonical order, for the offline default plan. */
export const DEFAULT_MATH_TOPICS: DefaultMathTopic[] = CANONICAL_MATH_TOPIC_ORDER.map(
  (slug) => ({
    slug,
    title: MATH_TOPIC_META[slug].title,
    lessonCount: MATH_TOPIC_META[slug].lessons.length,
    lessons: MATH_TOPIC_META[slug].lessons,
  }),
);

/** Published-lesson count for a slug, or 0 when it is not a known math topic. */
export function lessonCountForSlug(slug: string): number {
  return DEFAULT_MATH_TOPICS.find((topic) => topic.slug === slug)?.lessonCount ?? 0;
}

/**
 * The first lesson slug for a topic (its offline "entry" lesson), or null when
 * the slug is not a known math topic. Lets the offline default plan deep-link
 * straight to a concrete lesson instead of the generic catalog.
 */
export function firstLessonSlugForTopic(slug: string): string | null {
  return DEFAULT_MATH_TOPICS.find((topic) => topic.slug === slug)?.lessons[0] ?? null;
}
