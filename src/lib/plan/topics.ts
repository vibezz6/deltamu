/**
 * Bundled default math topic catalog.
 *
 * The six seeded math topics, in canonical order, with their published-lesson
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
  /** Count of published lessons seeded for the topic. */
  lessonCount: number;
}

/** Titles + lesson counts mirrored from the math seed migration. */
const MATH_TOPIC_META: Record<(typeof CANONICAL_MATH_TOPIC_ORDER)[number], TopicMeta> = {
  "number-sense": { title: "Number Sense", lessonCount: 3 },
  fractions: { title: "Fractions", lessonCount: 2 },
  percents: { title: "Percents", lessonCount: 2 },
  "pre-algebra": { title: "Pre-Algebra", lessonCount: 2 },
  "algebra-basics": { title: "Algebra Basics", lessonCount: 2 },
  "geometry-basics": { title: "Geometry Basics", lessonCount: 2 },
};

export interface DefaultMathTopic {
  slug: string;
  title: string;
  lessonCount: number;
}

/** The six math topics, in canonical order, for the offline default plan. */
export const DEFAULT_MATH_TOPICS: DefaultMathTopic[] = CANONICAL_MATH_TOPIC_ORDER.map(
  (slug) => ({
    slug,
    title: MATH_TOPIC_META[slug].title,
    lessonCount: MATH_TOPIC_META[slug].lessonCount,
  }),
);

/** Published-lesson count for a slug, or 0 when it is not a known math topic. */
export function lessonCountForSlug(slug: string): number {
  return DEFAULT_MATH_TOPICS.find((topic) => topic.slug === slug)?.lessonCount ?? 0;
}
