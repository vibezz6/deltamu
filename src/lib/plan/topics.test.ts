import { describe, it, expect } from "vitest";
import {
  DEFAULT_ENGLISH_TOPICS,
  DEFAULT_MATH_TOPICS,
  sliceCatalogForContinue,
  subjectForLessonSlug,
} from "@/lib/plan/topics";

describe("DEFAULT_MATH_TOPICS — offline catalog mirror", () => {
  it("has the seven canonical math topics in order", () => {
    expect(DEFAULT_MATH_TOPICS.map((t) => t.slug)).toEqual([
      "number-sense",
      "fractions",
      "percents",
      "pre-algebra",
      "algebra-basics",
      "geometry-basics",
      "data-statistics",
    ]);
  });

  it("derives lessonCount from the ordered lesson list (no drift)", () => {
    for (const topic of DEFAULT_MATH_TOPICS) {
      expect(topic.lessonCount).toBe(topic.lessons.length);
      expect(topic.lessons.length).toBeGreaterThan(0);
    }
  });

  it("sequences lessons by prerequisite, not authoring date", () => {
    const bySlug = Object.fromEntries(DEFAULT_MATH_TOPICS.map((topic) => [topic.slug, topic.lessons]));
    expect(bySlug["number-sense"]).toEqual([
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
    ]);
    expect(bySlug.fractions).toEqual([
      "fractions-basics",
      "comparing-fractions",
      "mixed-numbers",
      "adding-fractions",
      "fraction-operations",
    ]);
    expect(bySlug.percents).toEqual([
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
    ]);
    expect(bySlug["algebra-basics"]).toEqual([
      "expressions-variables",
      "combining-like-terms",
      "distributive-property",
      "solving-equations",
      "two-step-equations",
      "one-step-inequalities",
      "intro-to-functions",
    ]);
  });

  it("mirrors the seeded counts plus free-time tracks (90 lessons)", () => {
    const bySlug = Object.fromEntries(
      DEFAULT_MATH_TOPICS.map((topic) => [topic.slug, topic.lessonCount]),
    );
    const total = DEFAULT_MATH_TOPICS.reduce((n, t) => t.lessons.length + n, 0);
    expect(total).toBe(90);
    expect(bySlug["number-sense"]).toBe(16);
    expect(bySlug.fractions).toBe(5);
    expect(bySlug["algebra-basics"]).toBe(7);
    expect(bySlug["data-statistics"]).toBe(14);
    expect(bySlug.percents).toBe(35);
    expect(bySlug["pre-algebra"]).toBe(5);
    expect(bySlug["geometry-basics"]).toBe(8);
  });
});

describe("English first-steps mirror", () => {
  it("is fourteen topics from zero", () => {
    expect(DEFAULT_ENGLISH_TOPICS.map((t) => t.slug)).toEqual([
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
    ]);
    expect(DEFAULT_ENGLISH_TOPICS.flatMap((t) => t.lessons)).toEqual([
      "english-nouns-names",
      "english-verbs-do",
      "english-adjectives-how",
      "english-letters-you-know",
      "english-sounds-spanish-misses",
      "english-cognates-you-know",
      "english-false-friends",
      "english-i-am",
      "english-you-are",
      "english-a-an-the",
      "english-adjective-before",
      "english-this-that",
      "english-numbers-1-10",
      "english-he-she-is",
      "english-do-support",
      "english-we-they-are",
      "english-have-has",
      "english-was-were",
      "english-present-continuous",
      "english-object-pronouns",
      "english-want-need",
      "english-can-cannot",
      "english-because",
      "english-there-is",
      "english-lets",
      "english-days-time",
      "english-going-to",
      "english-like-dont-like",
      "english-please-thanks",
      "english-in-on-at",
    ]);
  });
});

describe("subjectForLessonSlug", () => {
  it("maps known slugs and rejects unknown", () => {
    expect(subjectForLessonSlug("english-i-am")).toBe("english");
    expect(subjectForLessonSlug("integers-absolute-value")).toBe("math");
    expect(subjectForLessonSlug("not-a-lesson")).toBeNull();
  });
});

describe("sliceCatalogForContinue", () => {
  const mixed = [
    { slug: "english-sounds-spanish-misses" },
    { slug: "english-cognates-you-know" },
    { slug: "integers-absolute-value" },
    { slug: "number-line-negatives" },
  ];

  it("keeps English when the last lesson was English", () => {
    expect(
      sliceCatalogForContinue(mixed, "english-sounds-spanish-misses").map((l) => l.slug),
    ).toEqual(["english-sounds-spanish-misses", "english-cognates-you-know"]);
  });

  it("keeps Math when the last lesson was Math", () => {
    expect(sliceCatalogForContinue(mixed, "integers-absolute-value").map((l) => l.slug)).toEqual([
      "integers-absolute-value",
      "number-line-negatives",
    ]);
  });

  it("starts Size the book on a clean slate when those slugs exist", () => {
    const withTrack = [{ slug: "points-times-value" }, { slug: "size-from-risk" }, ...mixed];
    expect(sliceCatalogForContinue(withTrack, null).map((l) => l.slug)).toEqual([
      "points-times-value",
      "size-from-risk",
    ]);
  });

  it("starts math when Size the book slugs are absent", () => {
    expect(sliceCatalogForContinue(mixed, null).map((l) => l.slug)).toEqual([
      "integers-absolute-value",
      "number-line-negatives",
    ]);
  });
});
