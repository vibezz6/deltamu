import { describe, it, expect } from "vitest";
import {
  DEFAULT_MATH_TOPICS,
  lessonCountForSlug,
  firstLessonSlugForTopic,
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

  it("mirrors the seeded counts (41 lessons total across 7 topics)", () => {
    const total = DEFAULT_MATH_TOPICS.reduce((n, t) => n + t.lessons.length, 0);
    expect(total).toBe(42);
    expect(lessonCountForSlug("number-sense")).toBe(6);
    expect(lessonCountForSlug("fractions")).toBe(5);
    expect(lessonCountForSlug("algebra-basics")).toBe(7);
    expect(lessonCountForSlug("data-statistics")).toBe(5);
    expect(lessonCountForSlug("percents")).toBe(6);
    expect(lessonCountForSlug("pre-algebra")).toBe(5);
    expect(lessonCountForSlug("geometry-basics")).toBe(8);
    expect(lessonCountForSlug("not-a-topic")).toBe(0);
  });
});

describe("firstLessonSlugForTopic", () => {
  it("returns the topic's first seeded lesson slug", () => {
    expect(firstLessonSlugForTopic("number-sense")).toBe("integers-absolute-value");
    expect(firstLessonSlugForTopic("fractions")).toBe("fractions-basics");
    expect(firstLessonSlugForTopic("geometry-basics")).toBe("perimeter-area");
  });

  it("returns null for an unknown topic", () => {
    expect(firstLessonSlugForTopic("not-a-topic")).toBeNull();
  });
});
