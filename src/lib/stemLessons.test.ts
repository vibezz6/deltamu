import { describe, it, expect } from "vitest";
import { getLessonsForFocus, practiceSolution, practicePrompt } from "@/lib/stemLessons";

describe("stemLessons tracks", () => {
  it("loads the Math track", () => {
    const math = getLessonsForFocus("math");
    expect(math.length).toBeGreaterThan(0);
    expect(math.every((l) => l.focus === "math")).toBe(true);
  });

  it("loads the CS track", () => {
    const cs = getLessonsForFocus("cs");
    expect(cs.length).toBeGreaterThan(0);
    expect(cs.every((l) => l.focus === "cs")).toBe(true);
  });

  it("loads the Science track (Phase 3 model foundation)", () => {
    const science = getLessonsForFocus("science");
    expect(science.length).toBeGreaterThanOrEqual(2);
    expect(science.every((l) => l.focus === "science")).toBe(true);
  });

  it("Science blocks are complete teaching units", () => {
    const science = getLessonsForFocus("science");
    for (const l of science) {
      expect(l.title.length).toBeGreaterThan(0);
      expect(l.hook.length).toBeGreaterThan(0);
      expect(l.concept.length).toBeGreaterThan(0);
      expect(l.workedExamples.length).toBeGreaterThan(0);
      expect(l.tryIt.length).toBeGreaterThan(0);
      expect(l.practice.length).toBeGreaterThan(0);
      expect(l.pitfalls.length).toBeGreaterThan(0);
      expect(l.quiz.length).toBeGreaterThan(0);
      // Worked examples must carry a real solution + explanation (no faked feedback).
      expect(l.workedExamples.every((w) => w.solution.length > 0 && w.explanation.length > 0)).toBe(true);
      // Every quiz item has a correct index in range and an explanation.
      expect(l.quiz.every((q) => q.correct >= 0 && q.correct < q.options.length && q.explain.length > 0)).toBe(true);
    }
  });

  it("Science practice items carry worked solutions", () => {
    const science = getLessonsForFocus("science");
    const allPractice = science.flatMap((l) => l.practice);
    expect(allPractice.length).toBeGreaterThan(0);
    // Each science practice item is the object form with a solution (real feedback).
    expect(allPractice.every((p) => !!practiceSolution(p) && practicePrompt(p).length > 0)).toBe(true);
  });
});
