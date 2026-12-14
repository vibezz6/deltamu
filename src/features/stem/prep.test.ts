import { describe, expect, it } from "vitest";
import { compileQueue } from "@/features/stem/desk/compileQueue";
import { getPlayableLessonBySlug } from "@/features/stem/catalog";
import {
  PREP_SITTING_01_SLUG,
  PREP_SITTING_02_SLUG,
  PREP_SITTING_03_SLUG,
  PREP_SITTING_04_SLUG,
  PREP_SITTING_05_SLUG,
  PREP_SITTING_06_SLUG,
  PREP_SITTING_07_SLUG,
  PREP_SITTING_08_SLUG,
  PREP_SITTING_09_SLUG,
  PREP_SITTING_10_SLUG,
  PREP_TRACK_A,
  PREP_TRACK_ALL_SLUGS,
  PREP_TRACK_SLUGS,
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
    expect(lesson.pitfalls.length).toBeGreaterThanOrEqual(3);
  });

  it("lives in the math subject on the full Track A order", () => {
    expect(subjectForLessonSlug(PREP_SITTING_01_SLUG)).toBe("math");
    expect(subjectForLessonSlug(PREP_SITTING_02_SLUG)).toBe("math");
    expect(trackSlugsFor(PREP_SITTING_01_SLUG)).toEqual([...PREP_TRACK_ALL_SLUGS]);
  });

  it("Sitting 03 has exactly one right answer (15/18 trap removed)", () => {
    const quiz = getPrepSittingBySlug(PREP_SITTING_03_SLUG)!.quiz[0];
    expect(quiz.options).not.toContain("15/18");
    expect(quiz.options[quiz.correct]).toBe("10/12");
  });

  it("lists Track A 01–10 with built slugs playable", () => {
    expect(PREP_TRACK_A).toHaveLength(10);
    expect(PREP_TRACK_A[0]).toMatchObject({ n: "01", slug: PREP_SITTING_01_SLUG });
    expect(PREP_TRACK_A[1]).toMatchObject({ n: "02", slug: PREP_SITTING_02_SLUG });
    expect(PREP_TRACK_SLUGS).toHaveLength(10);
    expect([...PREP_TRACK_SLUGS]).toEqual([...PREP_TRACK_ALL_SLUGS]);
    for (const slug of PREP_TRACK_SLUGS) {
      expect(getPrepSittingBySlug(slug)?.slug).toBe(slug);
    }
  });

  it("Sitting 02 plays the 4-step desk with a sealed 6-option check", () => {
    const lesson = getPrepSittingBySlug(PREP_SITTING_02_SLUG)!;
    expect(lesson.teach).toHaveLength(3);
    expect(lesson.tryIt).toHaveLength(4);
    const queue = compileQueue(lesson);
    expect(queue.map((item) => item.kind)).toEqual([
      "teach",
      "worked",
      "attempt",
      "check",
    ]);
    expect(getPlayableLessonBySlug(PREP_SITTING_02_SLUG)).toBe(lesson);
    const quiz = lesson.quiz[0];
    expect(quiz.options).toHaveLength(6);
    expect(quiz.options[quiz.correct]).toBe("3/4");
    expect(lesson.pitfalls.length).toBeGreaterThanOrEqual(3);
    expect(lesson.reflectPrompt.length).toBeGreaterThan(0);
  });

  it("honest curriculum validators hold across Track A", () => {
    const filler = ["todo", "lorem", "tbd", "coming soon", "write here"];
    for (const slug of PREP_TRACK_SLUGS) {
      const lesson = getPrepSittingBySlug(slug)!;
      expect(lesson.tryIt.length, `${slug} tries`).toBeGreaterThanOrEqual(2);
      expect(lesson.tryIt.length, `${slug} tries`).toBeLessThanOrEqual(4);
      for (const attempt of lesson.tryIt) {
        expect(typeof attempt, `${slug} structured try`).toBe("object");
        if (typeof attempt === "string") continue;
        expect(attempt.prompt.trim().length, `${slug} try prompt`).toBeGreaterThan(10);
        expect((attempt.solution ?? "").trim().length, `${slug} try solution`).toBeGreaterThan(0);
        expect((attempt.explanation ?? "").trim().length, `${slug} try explanation`).toBeGreaterThan(10);
        for (const word of filler) {
          expect(attempt.prompt.toLowerCase(), `${slug} filler`).not.toContain(word);
        }
      }
      for (const worked of lesson.workedExamples) {
        expect(worked.problem.trim().length, `${slug} worked problem`).toBeGreaterThan(0);
        expect(worked.solution.trim().length, `${slug} worked solution`).toBeGreaterThan(0);
        expect(worked.explanation.trim().length, `${slug} worked why`).toBeGreaterThan(20);
      }
      const quiz = lesson.quiz[0];
      expect(new Set(quiz.options).size, `${slug} unique choices`).toBe(quiz.options.length);
      expect(quiz.correct, `${slug} key index`).toBeGreaterThanOrEqual(0);
      expect(quiz.correct, `${slug} key index`).toBeLessThan(quiz.options.length);
      expect(quiz.explain.trim().length, `${slug} key why`).toBeGreaterThan(10);
      for (const pitfall of lesson.pitfalls) {
        expect(pitfall.trim().length, `${slug} pitfall`).toBeGreaterThan(20);
      }
    }
  });

  it("depth floors hold across Track A (3 beats, worked, 4 tries, sealed key, reflect, pitfalls)", () => {
    const kingKeys: Record<string, string> = {
      [PREP_SITTING_01_SLUG]: "6,000",
      [PREP_SITTING_02_SLUG]: "3/4",
      [PREP_SITTING_03_SLUG]: "10/12",
      [PREP_SITTING_04_SLUG]: "8/100",
      [PREP_SITTING_05_SLUG]: "25",
      [PREP_SITTING_06_SLUG]: "2/3 cup/bowl",
      [PREP_SITTING_07_SLUG]: "15",
      [PREP_SITTING_08_SLUG]: "11",
      [PREP_SITTING_09_SLUG]:
        "A ratio compares two quantities in a fixed order, like 2 cups water to 1 cup rice.",
      [PREP_SITTING_10_SLUG]:
        "Check answers only after paper try; jot one miss and one win; set the next block.",
    };
    for (const slug of PREP_TRACK_SLUGS) {
      const lesson = getPrepSittingBySlug(slug);
      expect(lesson, slug).not.toBeNull();
      expect(lesson!.teach, slug).toHaveLength(3);
      expect(lesson!.workedExamples.length, slug).toBeGreaterThanOrEqual(1);
      expect(lesson!.tryIt.length, slug).toBe(4);
      expect(lesson!.quiz, slug).toHaveLength(1);
      expect(lesson!.quiz[0].options.length, slug).toBeLessThanOrEqual(6);
      expect(lesson!.quiz[0].options[lesson!.quiz[0].correct], slug).toBe(kingKeys[slug]);
      expect(lesson!.reflectPrompt.length, slug).toBeGreaterThan(0);
      expect(lesson!.pitfalls.length, slug).toBeGreaterThanOrEqual(3);
      expect(compileQueue(lesson!).map((item) => item.kind), slug).toEqual([
        "teach",
        "worked",
        "attempt",
        "check",
      ]);
    }
  });

  it.each([
    { slug: PREP_SITTING_03_SLUG, answer: "10/12", n: "03" },
    { slug: PREP_SITTING_04_SLUG, answer: "8/100", n: "04" },
    { slug: PREP_SITTING_05_SLUG, answer: "25", n: "05" },
    { slug: PREP_SITTING_06_SLUG, answer: "2/3 cup/bowl", n: "06" },
    { slug: PREP_SITTING_07_SLUG, answer: "15", n: "07" },
    { slug: PREP_SITTING_08_SLUG, answer: "11", n: "08" },
    {
      slug: PREP_SITTING_09_SLUG,
      answer: "A ratio compares two quantities in a fixed order, like 2 cups water to 1 cup rice.",
      n: "09",
    },
    {
      slug: PREP_SITTING_10_SLUG,
      answer:
        "Check answers only after paper try; jot one miss and one win; set the next block.",
      n: "10",
    },
  ])("Sitting $n plays the desk with sealed check $answer", ({ slug, answer }) => {
    const lesson = getPrepSittingBySlug(slug)!;
    expect(lesson.teach).toHaveLength(3);
    expect(lesson.tryIt).toHaveLength(4);
    expect(compileQueue(lesson).map((item) => item.kind)).toEqual([
      "teach",
      "worked",
      "attempt",
      "check",
    ]);
    expect(getPlayableLessonBySlug(slug)).toBe(lesson);
    const quiz = lesson.quiz[0];
    expect(quiz.options).toHaveLength(6);
    expect(quiz.options[quiz.correct]).toBe(answer);
    expect(lesson.pitfalls.length).toBeGreaterThanOrEqual(3);
    expect(lesson.reflectPrompt.length).toBeGreaterThan(0);
  });
});
