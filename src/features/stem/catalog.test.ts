import { describe, expect, it } from "vitest";
import { DEFAULT_MATH_TOPICS } from "@/lib/plan/topics";
import { nextPlayableLesson } from "@/lib/plan/nextLesson";
import {
  GENERATED_LESSONS,
  GENERATED_TOPICS,
} from "@/features/stem/catalog.generated";
import {
  getGeneratedLessonBySlug,
  getOfflineCatalog,
  getPlayableLessonBySlug,
  getPlayableLessons,
  HAND_AUTHORED_SAMPLE_SLUGS,
} from "@/features/stem/catalog";
import { getSampleLessonBySlug } from "@/features/stem/sampleLessons";

describe("offline catalog", () => {
  it("snapshots every seeded published lesson", () => {
    const seeded = DEFAULT_MATH_TOPICS.flatMap((topic) => topic.lessons);
    expect(GENERATED_TOPICS.map((topic) => topic.slug)).toEqual(
      DEFAULT_MATH_TOPICS.map((topic) => topic.slug),
    );
    expect(GENERATED_LESSONS.map((lesson) => lesson.slug)).toEqual(seeded);
    expect(getOfflineCatalog().topics.flatMap((topic) => topic.lessons.map((l) => l.slug))).toEqual(
      seeded,
    );
  });

  it("lets the four hand-authored samples win on their slugs", () => {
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

  it("walks Continue / next chips across the full playable list", () => {
    const playable = getPlayableLessons();
    expect(nextPlayableLesson("integers-absolute-value", playable, playable)?.slug).toBe(
      "number-line-negatives",
    );
    expect(nextPlayableLesson("number-line-negatives", playable, playable)?.slug).toBe(
      "factors-multiples",
    );
  });
});
