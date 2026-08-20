import { describe, expect, it } from "vitest";
import {
  DEFAULT_ENGLISH_TOPICS,
  DEFAULT_MATH_TOPICS,
  sliceCatalogForContinue,
} from "@/lib/plan/topics";
import { nextPlayableLesson } from "@/lib/plan/nextLesson";
import {
  GENERATED_LESSONS,
  GENERATED_SUBJECTS,
  GENERATED_TOPICS,
} from "@/features/stem/catalog.generated";
import {
  getGeneratedLessonBySlug,
  getOfflineCatalog,
  getPlayableLessonBySlug,
  getPlayableLessons,
  HAND_AUTHORED_SAMPLE_SLUGS,
} from "@/features/stem/catalog";
import { ENGLISH_SAMPLE_SLUGS, getSampleLessonBySlug } from "@/features/stem/sampleLessons";

describe("offline catalog", () => {
  it("snapshots math and English as two active subjects", () => {
    expect(GENERATED_SUBJECTS.map((subject) => subject.slug)).toEqual(["english", "math"]);
    const mathTopicIds = new Set(
      GENERATED_TOPICS.filter((topic) => {
        const subject = GENERATED_SUBJECTS.find((row) => row.id === topic.subject_id);
        return subject?.slug === "math";
      }).map((topic) => topic.id),
    );
    const mathSlugs = GENERATED_LESSONS.filter((lesson) => mathTopicIds.has(lesson.topic_id)).map(
      (lesson) => lesson.slug,
    );
    expect(mathSlugs).toEqual(DEFAULT_MATH_TOPICS.flatMap((topic) => topic.lessons));

    const english = getOfflineCatalog().subjects.find((row) => row.subject.slug === "english");
    expect(english?.topics.flatMap((topic) => topic.lessons.map((l) => l.slug))).toEqual(
      DEFAULT_ENGLISH_TOPICS.flatMap((topic) => topic.lessons),
    );
  });

  it("lets the four hand-authored math samples win on their slugs", () => {
    expect(HAND_AUTHORED_SAMPLE_SLUGS).toEqual([
      "integers-absolute-value",
      "number-line-negatives",
      "fraction-operations",
      "percents-ratios",
    ]);
    for (const slug of HAND_AUTHORED_SAMPLE_SLUGS) {
      const sample = getSampleLessonBySlug(slug);
      const playable = getPlayableLessonBySlug(slug);
      expect(sample).not.toBeNull();
      expect(playable).toBe(sample);
      expect(playable?.id.startsWith("stem-math-")).toBe(true);
    }
  });

  it("lets the four English samples win on their slugs", () => {
    expect([...ENGLISH_SAMPLE_SLUGS]).toEqual(
      DEFAULT_ENGLISH_TOPICS.flatMap((topic) => topic.lessons),
    );
    for (const slug of ENGLISH_SAMPLE_SLUGS) {
      const sample = getSampleLessonBySlug(slug);
      const playable = getPlayableLessonBySlug(slug);
      expect(sample).not.toBeNull();
      expect(playable).toBe(sample);
      expect(playable?.focus).toBe("english");
    }
  });

  it("plays every other published authored lesson from the snapshot", () => {
    const playable = getPlayableLessons();
    expect(playable.map((lesson) => lesson.slug)).toEqual(
      GENERATED_LESSONS.map((lesson) => lesson.slug),
    );
    const factors = getPlayableLessonBySlug("factors-multiples");
    expect(factors).not.toBeNull();
    expect(factors?.id).toBe(getGeneratedLessonBySlug("factors-multiples")?.id);
    expect(factors?.title).toMatch(/factors/i);
    expect(factors?.quiz.length).toBeGreaterThan(0);
    expect(factors?.tryIt.length).toBeGreaterThan(0);
  });

  it("walks Next inside one subject", () => {
    const playable = getPlayableLessons();
    const math = sliceCatalogForContinue(playable, "integers-absolute-value");
    const english = sliceCatalogForContinue(playable, "english-i-am");
    expect(nextPlayableLesson("integers-absolute-value", math, math)?.slug).toBe(
      "multiply-divide-integers",
    );
    expect(nextPlayableLesson("english-i-am", english, english)?.slug).toBe("english-you-are");
    expect(nextPlayableLesson("english-this-that", english, english)?.slug).toBe(
      "english-numbers-1-10",
    );
    expect(nextPlayableLesson("english-do-support", english, english)?.slug).toBe(
      "english-we-they-are",
    );
    expect(nextPlayableLesson("english-was-were", english, english)).toBeNull();
    expect(nextPlayableLesson("english-sounds-spanish-misses", english, english)?.slug).toBe(
      "english-cognates-you-know",
    );
  });
});
