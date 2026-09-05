/**
 * Bundled default math topic catalog.
 *
 * The seven seeded math topics, in canonical order, with their published-lesson
 * counts mirrored from the math seed + catalog expansions.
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
    lessons: [
      "number-line-negatives",
      "adding-subtracting-integers",
      "integers-absolute-value",
      "multiply-divide-integers",
      "factors-multiples",
      "prime-factorization",
      "sleep-hours-percent",
      "screen-time-percent",
      "km-per-hour",
      "lempira-times-rate",
      "rule-of-72",
      "ml-to-liters",
      "hours-to-cover-loss",
      "half-the-book",
      "two-step-story",
      "find-the-wrong-step",
    ],
  },
  fractions: {
    title: "Fractions",
    lessons: [
      "fractions-basics",
      "comparing-fractions",
      "mixed-numbers",
      "adding-fractions",
      "fraction-operations",
    ],
  },
  percents: {
    title: "Percents",
    lessons: [
      "decimals-rounding",
      "decimal-operations",
      "percents-ratios",
      "percent-change",
      "rates-unit-rates",
      "solving-proportions",
      "points-times-value",
      "legal-tick",
      "size-from-risk",
      "two-to-four",
      "stop-from-prices",
      "r-multiples",
      "target-from-2r",
      "risk-percent-of-account",
      "notional-is-not-risk",
      "fees-round-trip",
      "ticket-go",
      "nes-heavier",
      "no-silent-clamp",
      "fill-stop-tp-prices",
      "actual-r-vs-budget-r",
      "overnight-is-no",
      "tick-value",
      "three-losses",
      "win-one-lose-two",
      "hours-times-wage",
      "paycheck-tax",
      "unit-price",
      "inflation-of-the-book",
      "compound-once",
      "apr-is-not-the-bill",
      "save-thirty-or-risk-thirty",
      "tip-vs-risk-percent",
      "overtime-wage",
      "rent-share",
    ],
  },
  "pre-algebra": {
    title: "Pre-Algebra",
    lessons: ["order-of-operations", "exponents-powers", "square-roots", "scientific-notation", "negative-exponents"],
  },
  "algebra-basics": {
    title: "Algebra Basics",
    lessons: [
      "expressions-variables",
      "combining-like-terms",
      "distributive-property",
      "solving-equations",
      "two-step-equations",
      "one-step-inequalities",
      "intro-to-functions",
    ],
  },
  "geometry-basics": {
    title: "Geometry Basics",
    lessons: ["perimeter-area", "angles-lines", "circles", "triangles-angle-sum", "coordinate-plane", "volume-prisms", "pythagorean-theorem", "similar-triangles"],
  },
  "data-statistics": {
    title: "Data & Statistics",
    lessons: [
      "mean-median-mode",
      "range-and-spread",
      "probability-basics",
      "choosing-average",
      "histograms",
      "expected-value",
      "coincidence-is-not-edge",
      "sample-of-one",
      "average-vs-last",
      "gambler-fallacy",
      "independence-two-trades",
      "expected-value-dollars",
      "base-rate-rare",
      "stop-the-day-percent",
    ],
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

/** The seven math topics, in canonical order, for the offline catalog. */
export const DEFAULT_MATH_TOPICS: DefaultMathTopic[] = CANONICAL_MATH_TOPIC_ORDER.map(
  (slug) => ({
    slug,
    title: MATH_TOPIC_META[slug].title,
    lessonCount: MATH_TOPIC_META[slug].lessons.length,
    lessons: MATH_TOPIC_META[slug].lessons,
  }),
);

export const CANONICAL_ENGLISH_TOPIC_ORDER = [
  "the-pieces",
  "sound",
  "words-you-have",
  "first-sentence",
  "build-the-sentence",
  "numbers",
  "he-and-she",
  "ask-and-no",
  "we-and-they",
  "have-and-has",
  "yesterday",
  "right-now",
  "why-and-there",
  "street-talk",
] as const;

const ENGLISH_TOPIC_META: Record<(typeof CANONICAL_ENGLISH_TOPIC_ORDER)[number], TopicMeta> = {
  "the-pieces": {
    title: "1 · The pieces / Las piezas",
    lessons: ["english-nouns-names", "english-verbs-do", "english-adjectives-how"],
  },
  sound: {
    title: "2 · Sound / El oído",
    lessons: ["english-letters-you-know", "english-sounds-spanish-misses"],
  },
  "words-you-have": {
    title: "3 · Words you have / Palabras que ya tenés",
    lessons: ["english-cognates-you-know", "english-false-friends"],
  },
  "first-sentence": {
    title: "4 · First sentence / La primera oración",
    lessons: ["english-i-am"],
  },
  "build-the-sentence": {
    title: "5 · Build the sentence / Armá la oración",
    lessons: [
      "english-you-are",
      "english-a-an-the",
      "english-adjective-before",
      "english-this-that",
    ],
  },
  numbers: {
    title: "6 · Numbers / Los números",
    lessons: ["english-numbers-1-10"],
  },
  "he-and-she": {
    title: "7 · He and she / Él y ella",
    lessons: ["english-he-she-is"],
  },
  "ask-and-no": {
    title: "8 · Ask and no / Preguntá y no",
    lessons: ["english-do-support"],
  },
  "we-and-they": {
    title: "9 · We and they / Nosotros y ellos",
    lessons: ["english-we-they-are"],
  },
  "have-and-has": {
    title: "10 · Have / Tener",
    lessons: ["english-have-has"],
  },
  yesterday: {
    title: "11 · Yesterday / Ayer",
    lessons: ["english-was-were"],
  },
  "right-now": {
    title: "12 · Right now / Ahora",
    lessons: [
      "english-present-continuous",
      "english-object-pronouns",
      "english-want-need",
      "english-can-cannot",
    ],
  },
  "why-and-there": {
    title: "13 · Why and there / Por qué y hay",
    lessons: ["english-because", "english-there-is", "english-lets", "english-days-time"],
  },
  "street-talk": {
    title: "14 · Street talk / En la calle",
    lessons: [
      "english-going-to",
      "english-like-dont-like",
      "english-please-thanks",
      "english-in-on-at",
    ],
  },
};

/** English A0 topics, in canonical order. */
export const DEFAULT_ENGLISH_TOPICS: DefaultMathTopic[] = CANONICAL_ENGLISH_TOPIC_ORDER.map(
  (slug) => ({
    slug,
    title: ENGLISH_TOPIC_META[slug].title,
    lessonCount: ENGLISH_TOPIC_META[slug].lessons.length,
    lessons: ENGLISH_TOPIC_META[slug].lessons,
  }),
);

export type SubjectSlug = "math" | "english";

const MATH_LESSON_SLUGS = new Set(DEFAULT_MATH_TOPICS.flatMap((topic) => topic.lessons));
const ENGLISH_LESSON_SLUGS = new Set(DEFAULT_ENGLISH_TOPICS.flatMap((topic) => topic.lessons));

/** v4 Size-the-book track — Continue clean start + /learn group + close Next. */
export const SIZE_THE_BOOK_SLUGS = [
  "points-times-value",
  "legal-tick",
  "size-from-risk",
  "two-to-four",
  "stop-from-prices",
  "r-multiples",
  "target-from-2r",
  "risk-percent-of-account",
  "notional-is-not-risk",
  "fees-round-trip",
  "expected-value",
  "ticket-go",
  "nes-heavier",
  "no-silent-clamp",
  "fill-stop-tp-prices",
  "actual-r-vs-budget-r",
  "overnight-is-no",
  "tick-value",
  "three-losses",
  "win-one-lose-two",
] as const;

export const ADULT_MONEY_SLUGS = [
  "hours-times-wage",
  "paycheck-tax",
  "unit-price",
  "inflation-of-the-book",
  "compound-once",
  "apr-is-not-the-bill",
  "save-thirty-or-risk-thirty",
  "tip-vs-risk-percent",
  "overtime-wage",
  "rent-share",
] as const;

export const ODDS_LIFE_SLUGS = [
  "coincidence-is-not-edge",
  "sample-of-one",
  "average-vs-last",
  "gambler-fallacy",
  "independence-two-trades",
  "expected-value-dollars",
  "base-rate-rare",
  "stop-the-day-percent",
] as const;

export const LIFE_MATH_SLUGS = [
  "sleep-hours-percent",
  "screen-time-percent",
  "km-per-hour",
  "lempira-times-rate",
  "rule-of-72",
  "ml-to-liters",
  "hours-to-cover-loss",
  "half-the-book",
  "two-step-story",
  "find-the-wrong-step",
] as const;

const MATH_TRACKS = [
  SIZE_THE_BOOK_SLUGS,
  ADULT_MONEY_SLUGS,
  ODDS_LIFE_SLUGS,
  LIFE_MATH_SLUGS,
] as const;

export const ALL_TRACK_SLUGS = new Set<string>(MATH_TRACKS.flatMap((track) => [...track]));

/** Prep Track A slugs — the Prep curriculum story (not Legacy).
 * Order lives in prep.ts (single source); unbuilt slugs simply miss. */
const PREP_LESSON_SLUGS: ReadonlySet<string> = new Set<string>([
  "prep-whole-numbers",
  "prep-fractions-parts-line",
  "prep-equivalent-fractions",
  "prep-decimals-fractions",
  "prep-percents-hundred",
  "prep-ratio-rate",
  "prep-proportions",
  "prep-letters-numbers",
  "prep-write-five-sentences",
  "prep-sit-sixty-minutes",
]);

/** Full Track A order for Continue/Next walks (unbuilt slugs simply miss). */
const PREP_TRACK_ORDER: readonly string[] = [...PREP_LESSON_SLUGS];

/** Which subject a lesson slug belongs to, or null when unknown. */
export function subjectForLessonSlug(slug: string): SubjectSlug | null {
  if (ENGLISH_LESSON_SLUGS.has(slug)) return "english";
  if (MATH_LESSON_SLUGS.has(slug) || PREP_LESSON_SLUGS.has(slug)) return "math";
  return null;
}

export function trackSlugsFor(slug: string): readonly string[] | null {
  if (PREP_LESSON_SLUGS.has(slug)) return PREP_TRACK_ORDER;
  for (const track of MATH_TRACKS) {
    if ((track as readonly string[]).includes(slug)) return track;
  }
  return null;
}

/**
 * Continue / Next walk one subject. Clean start (no lastSlug) is Size the book
 * when those slugs are in the list, else math. Named tracks stay on themselves.
 */
export function sliceCatalogForContinue<T extends { slug: string }>(
  all: readonly T[],
  lastSlug: string | null | undefined,
): T[] {
  const pick = (slugs: readonly string[]) =>
    slugs.map((slug) => all.find((lesson) => lesson.slug === slug)).filter(
      (lesson): lesson is T => Boolean(lesson),
    );

  if (!lastSlug) {
    const track = pick(SIZE_THE_BOOK_SLUGS);
    if (track.length > 0) return track;
    const math = all.filter((lesson) => MATH_LESSON_SLUGS.has(lesson.slug));
    return math.length > 0 ? math : [...all];
  }
  const named = trackSlugsFor(lastSlug);
  if (named) {
    const track = pick(named);
    if (track.length > 0) return track;
  }
  const subject = subjectForLessonSlug(lastSlug) ?? "math";
  const slugs = subject === "english" ? ENGLISH_LESSON_SLUGS : MATH_LESSON_SLUGS;
  const sliced = all.filter((lesson) => slugs.has(lesson.slug));
  return sliced.length > 0 ? sliced : [...all];
}
