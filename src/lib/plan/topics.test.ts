import { describe, it, expect } from "vitest";
import { DEFAULT_MATH_TOPICS } from "@/lib/plan/topics";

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

  it("mirrors the seeded counts (42 lessons total across 7 topics)", () => {
    const bySlug = Object.fromEntries(
      DEFAULT_MATH_TOPICS.map((topic) => [topic.slug, topic.lessonCount]),
    );
    const total = DEFAULT_MATH_TOPICS.reduce((n, t) => t.lessons.length + n, 0);
    expect(total).toBe(42);
    expect(bySlug["number-sense"]).toBe(6);
    expect(bySlug.fractions).toBe(5);
    expect(bySlug["algebra-basics"]).toBe(7);
    expect(bySlug["data-statistics"]).toBe(5);
    expect(bySlug.percents).toBe(6);
    expect(bySlug["pre-algebra"]).toBe(5);
    expect(bySlug["geometry-basics"]).toBe(8);
  });
});
