/**
 * PLACEHOLDER calibration question set.
 *
 * These are deliberately light, "real-ish" math questions used only to power
 * the low-stakes placement/calibration shell so the flow renders and computes
 * end-to-end — including before any Supabase project is connected. They are NOT
 * authored curriculum; the real, sequenced problem bank arrives with the lesson
 * content work and will be sourced from the `problems` table instead.
 *
 * Framing note: nothing here is a "test". There is no timer, no per-question
 * right/wrong reveal, and every question is skippable. The point is only to
 * find a comfortable *starting line*.
 *
 * `topicSlug` values intentionally match the seeded Math topic slugs
 * (see supabase/migrations/0004_seed_math.sql) so a recommendation maps cleanly
 * onto real content once it exists.
 */

/** The calibration topics, in the gentle order we'd nudge a learner through. */
export const CALIBRATION_TOPICS = [
  { slug: "number-sense", title: "Number Sense" },
  { slug: "fractions", title: "Fractions" },
  { slug: "percents", title: "Percents" },
  { slug: "pre-algebra", title: "Pre-Algebra" },
] as const;

export type TopicSlug = (typeof CALIBRATION_TOPICS)[number]["slug"];

/** Human title for a calibration topic slug (falls back to the slug itself). */
export function topicTitle(slug: string): string {
  return CALIBRATION_TOPICS.find((t) => t.slug === slug)?.title ?? slug;
}

export interface CalibrationQuestion {
  /** Stable id, also used as the React key and persisted in `selected`. */
  id: string;
  topicSlug: TopicSlug;
  prompt: string;
  /** Answer choices shown as selectable cards; order is meaningful. */
  choices: string[];
  /** Index into `choices` of the intended answer. Never surfaced to the learner. */
  answerIndex: number;
  /** 1 = gentle, 2 = middle, 3 = stretch. Used only for a calm spread. */
  difficulty: 1 | 2 | 3;
}

/**
 * ~12 questions spread across number-sense → fractions → percents → pre-algebra,
 * roughly three per topic and laddered from gentle (1) to stretch (3).
 */
export const CALIBRATION_QUESTIONS: readonly CalibrationQuestion[] = [
  // number-sense
  {
    id: "ns-1",
    topicSlug: "number-sense",
    prompt: "Which of these numbers is the greatest?",
    choices: ["-12", "-3", "0", "-20"],
    answerIndex: 2,
    difficulty: 1,
  },
  {
    id: "ns-2",
    topicSlug: "number-sense",
    prompt: "What is 7 + (-4)?",
    choices: ["3", "-3", "11", "-11"],
    answerIndex: 0,
    difficulty: 1,
  },
  {
    id: "ns-3",
    topicSlug: "number-sense",
    prompt: "Which number is a factor of 24?",
    choices: ["5", "7", "8", "9"],
    answerIndex: 2,
    difficulty: 2,
  },

  // fractions
  {
    id: "fr-1",
    topicSlug: "fractions",
    prompt: "Which fraction is equivalent to 1/2?",
    choices: ["2/3", "3/6", "2/5", "4/6"],
    answerIndex: 1,
    difficulty: 1,
  },
  {
    id: "fr-2",
    topicSlug: "fractions",
    prompt: "What is 1/3 + 1/6?",
    choices: ["1/2", "2/9", "1/9", "2/3"],
    answerIndex: 0,
    difficulty: 2,
  },
  {
    id: "fr-3",
    topicSlug: "fractions",
    prompt: "Which is larger, 3/4 or 2/3?",
    choices: ["3/4", "2/3", "They are equal", "It can't be known"],
    answerIndex: 0,
    difficulty: 2,
  },

  // percents
  {
    id: "pc-1",
    topicSlug: "percents",
    prompt: "What is 50% of 40?",
    choices: ["20", "25", "15", "30"],
    answerIndex: 0,
    difficulty: 1,
  },
  {
    id: "pc-2",
    topicSlug: "percents",
    prompt: "Written as a percent, what is 0.25?",
    choices: ["2.5%", "25%", "250%", "0.25%"],
    answerIndex: 1,
    difficulty: 2,
  },
  {
    id: "pc-3",
    topicSlug: "percents",
    prompt: "A $20 shirt is marked 10% off. What is the new price?",
    choices: ["$18", "$22", "$10", "$19"],
    answerIndex: 0,
    difficulty: 2,
  },

  // pre-algebra
  {
    id: "pa-1",
    topicSlug: "pre-algebra",
    prompt: "Evaluate 3 + 4 × 2.",
    choices: ["11", "14", "10", "24"],
    answerIndex: 0,
    difficulty: 2,
  },
  {
    id: "pa-2",
    topicSlug: "pre-algebra",
    prompt: "What is 2³ (two to the power of three)?",
    choices: ["6", "8", "9", "16"],
    answerIndex: 1,
    difficulty: 2,
  },
  {
    id: "pa-3",
    topicSlug: "pre-algebra",
    prompt: "If x + 5 = 12, what is x?",
    choices: ["7", "17", "6", "5"],
    answerIndex: 0,
    difficulty: 3,
  },
] as const;

/** Total number of calibration questions — used for the quiet progress label. */
export const CALIBRATION_QUESTION_COUNT = CALIBRATION_QUESTIONS.length;
