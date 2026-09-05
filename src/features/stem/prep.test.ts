import { describe, expect, it } from "vitest";
import { compileQueue } from "@/features/stem/desk/compileQueue";
import { getPlayableLessonBySlug } from "@/features/stem/catalog";
import {
  PREP_SITTING_01_SLUG,
  PREP_TRACK_A,
  getPrepSittingBySlug,
} from "@/features/stem/prep";
import { subjectForLessonSlug, trackSlugsFor } from "@/lib/plan/topics";

describe("Prep Sitting 01", () => {
  it("is registered and playable unsigned", () => {
    const lesson = getPrepSittingBySlug(PREP_SITTING_01_SLUG);
    expect(lesson).not.toBeNull();
    expect(getPlayableLessonBySlug(PREP_SITTING_01_SLUG)).toBe(lesson ?? null);
  });

  it("compiles the 4-step desk queue (idea, worked, try, check)", () => {
    const lesson = getPrepSittingBySlug(PREP_SITTING_01_SLUG)!;
    expect(lesson.teach).toHaveLength(3);
    expect(lesson.tryIt.length).toBeGreaterThanOrEqual(4);
    const queue = compileQueue(lesson);
    expect(queue.map((item) => item.kind)).toEqual([
      "teach",
      "worked",
      "attempt",
      "check",
    ]);
  });

  it("keeps the check sealed: 6 options, thousands trap covered", () => {
    const quiz = getPrepSittingBySlug(PREP_SITTING_01_SLUG)!.quiz[0];
    expect(quiz.options).toHaveLength(6);
    expect(quiz.options[quiz.correct]).toBe("6,000");
    expect(quiz.options).toContain("6");
    expect(quiz.options).toContain("60");
  });

  it("carries reflect + pitfalls without extra desk steps", () => {
    const lesson = getPrepSittingBySlug(PREP_SITTING_01_SLUG)!;
    expect(lesson.reflectPrompt.length).toBeGreaterThan(0);
    expect(lesson.pitfalls).toHaveLength(3);
  });

  it("lives in the math subject on its own track", () => {
    expect(subjectForLessonSlug(PREP_SITTING_01_SLUG)).toBe("math");
    expect(trackSlugsFor(PREP_SITTING_01_SLUG)).toEqual([PREP_SITTING_01_SLUG]);
  });

  it("lists Track A 01–10 with only 01 playable", () => {
    expect(PREP_TRACK_A).toHaveLength(10);
    expect(PREP_TRACK_A[0]).toMatchObject({ n: "01", slug: PREP_SITTING_01_SLUG });
    expect(PREP_TRACK_A.slice(1).every((entry) => entry.slug === null)).toBe(true);
  });
});
