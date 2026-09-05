import { describe, it, expect } from "vitest";
import { dbLessonToPureLesson, type LessonContent } from "@/features/stem/dbLesson";
import type { LessonWithProblems, Problem } from "@/lib/content/queries";

function makeProblem(over: Partial<Problem> & { sort_order: number }): Problem {
  return {
    id: `p-${over.sort_order}`,
    lesson_id: "lesson-1",
    kind: "multiple_choice",
    prompt: `Question ${over.sort_order}?`,
    choices: ["A", "B", "C", "D"],
    answer: { correct_index: 1 },
    explanation: "Because.",
    sort_order: over.sort_order,
    created_at: "2026-01-01T00:00:00Z",
    ...over,
  } as Problem;
}

function makeLesson(
  content: unknown,
  problems: Problem[],
  over: Partial<LessonWithProblems> = {},
): LessonWithProblems {
  return {
    id: "lesson-1",
    topic_id: "topic-1",
    slug: "demo-lesson",
    title: "Demo Lesson",
    summary: "A short summary.",
    difficulty: 1,
    content,
    est_minutes: 10,
    sort_order: 1,
    is_published: true,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    problems,
    ...over,
  } as LessonWithProblems;
}

const fullContent: LessonContent = {
  hook: "A hook.",
  concept: "The core idea.",
  workedExamples: [{ problem: "1 + 1", solution: "2", explanation: "Add them." }],
  tryIt: ["Try 2 + 2."],
  practice: ["Practice 3 + 3."],
  pitfalls: ["Off-by-one."],
  reflectPrompt: "What stuck?",
};

describe("dbLessonToPureLesson — gating (stays 'Coming soon' until authored)", () => {
  it("returns null for the placeholder `blocks` content shape", () => {
    const placeholder = { blocks: [{ type: "idea", text: "Placeholder body." }] };
    expect(
      dbLessonToPureLesson(makeLesson(placeholder, [makeProblem({ sort_order: 1 })])),
    ).toBeNull();
  });

  it("returns null when content is missing or empty", () => {
    expect(dbLessonToPureLesson(makeLesson({}, [makeProblem({ sort_order: 1 })]))).toBeNull();
    expect(dbLessonToPureLesson(makeLesson(null, [makeProblem({ sort_order: 1 })]))).toBeNull();
  });

  it("requires at least one worked example", () => {
    const c = { ...fullContent, workedExamples: [] };
    expect(dbLessonToPureLesson(makeLesson(c, [makeProblem({ sort_order: 1 })]))).toBeNull();
  });

  it("requires at least one You-try item (the player cannot leave You-try empty)", () => {
    const c = { ...fullContent, tryIt: [] };
    expect(dbLessonToPureLesson(makeLesson(c, [makeProblem({ sort_order: 1 })]))).toBeNull();
  });

  it("requires at least one convertible Prove-It problem", () => {
    expect(dbLessonToPureLesson(makeLesson(fullContent, []))).toBeNull();
    const numericOnly = makeProblem({ sort_order: 1, kind: "numeric", choices: null, answer: { value: 0 } });
    expect(dbLessonToPureLesson(makeLesson(fullContent, [numericOnly]))).toBeNull();
  });
});

describe("dbLessonToPureLesson — Prove-It / problem index alignment (SRS-critical)", () => {
  it("builds quiz from problems in sort_order regardless of input order", () => {
    const problems = [
      makeProblem({ sort_order: 3, prompt: "Third?", answer: { correct_index: 2 } }),
      makeProblem({ sort_order: 1, prompt: "First?", answer: { correct_index: 0 } }),
      makeProblem({ sort_order: 2, prompt: "Second?", answer: { correct_index: 1 } }),
    ];
    const pure = dbLessonToPureLesson(makeLesson(fullContent, problems));
    expect(pure).not.toBeNull();
    expect(pure!.quiz.map((q) => q.q)).toEqual(["First?", "Second?", "Third?"]);
    expect(pure!.quiz.map((q) => q.correct)).toEqual([0, 1, 2]);
  });

  it("takes the leading run of MC problems and stops at a non-convertible row (no index drift)", () => {
    const problems = [
      makeProblem({ sort_order: 1 }),
      makeProblem({ sort_order: 2, kind: "numeric", choices: null, answer: { value: 5 } }),
      makeProblem({ sort_order: 3 }),
    ];
    const pure = dbLessonToPureLesson(makeLesson(fullContent, problems));
    // Only the first problem becomes a quiz item; quiz index i still maps to
    // ordered-problem i in the persistence layer.
    expect(pure!.quiz).toHaveLength(1);
    expect(pure!.quiz[0].q).toBe("Question 1?");
  });

  it("clamps an out-of-range correct_index to 0", () => {
    const p = makeProblem({ sort_order: 1, choices: ["A", "B"], answer: { correct_index: 9 } });
    const pure = dbLessonToPureLesson(makeLesson(fullContent, [p]));
    expect(pure!.quiz[0].correct).toBe(0);
  });

  it("treats a single-option problem as non-convertible", () => {
    const p = makeProblem({ sort_order: 1, choices: ["Only one"] });
    expect(dbLessonToPureLesson(makeLesson(fullContent, [p]))).toBeNull();
  });
});

describe("dbLessonToPureLesson — field mapping + fallbacks", () => {
  it("maps every authored field onto the PureLesson shape", () => {
    const pure = dbLessonToPureLesson(makeLesson(fullContent, [makeProblem({ sort_order: 1 })]));
    expect(pure).toMatchObject({
      id: "lesson-1",
      slug: "demo-lesson",
      focus: "math",
      title: "Demo Lesson",
      hook: "A hook.",
      concept: "The core idea.",
      reflectPrompt: "What stuck?",
    });
    expect(pure!.workedExamples).toHaveLength(1);
    expect(pure!.tryIt).toEqual(["Try 2 + 2."]);
    expect(pure!.practice).toEqual(["Practice 3 + 3."]);
    expect(pure!.pitfalls).toEqual(["Off-by-one."]);
  });

  it("falls back to the lesson summary when no hook is authored", () => {
    const noHook: LessonContent = { ...fullContent };
    delete noHook.hook;
    const pure = dbLessonToPureLesson(makeLesson(noHook, [makeProblem({ sort_order: 1 })]));
    expect(pure!.hook).toBe("A short summary.");
  });

  it("synthesizes a calm reflect prompt when none is authored", () => {
    const noReflect: LessonContent = { ...fullContent };
    delete noReflect.reflectPrompt;
    const pure = dbLessonToPureLesson(makeLesson(noReflect, [makeProblem({ sort_order: 1 })]));
    expect(pure!.reflectPrompt).toContain("Demo Lesson");
  });

  it("defaults optional arrays (practice, pitfalls) to empty when absent", () => {
    const minimal: LessonContent = {
      concept: "Idea.",
      workedExamples: [{ problem: "q", solution: "s", explanation: "e" }],
      tryIt: ["t"],
    };
    const pure = dbLessonToPureLesson(makeLesson(minimal, [makeProblem({ sort_order: 1 })]));
    expect(pure!.practice).toEqual([]);
    expect(pure!.pitfalls).toEqual([]);
  });

  it("passes authored teach beats through to the player", () => {
    const withTeach: LessonContent = {
      ...fullContent,
      teach: [
        { title: "Idea", body: "The gist.", example: { problem: "1+1", result: "2" }, takeaway: "Add." },
        { body: "More." },
      ],
    };
    const pure = dbLessonToPureLesson(makeLesson(withTeach, [makeProblem({ sort_order: 1 })]));
    expect(pure!.teach).toHaveLength(2);
    expect(pure!.teach![0].title).toBe("Idea");
    expect(pure!.teach![0].example).toEqual({ problem: "1+1", result: "2" });
  });

  it("leaves teach undefined when none is authored (player falls back to one beat)", () => {
    const pure = dbLessonToPureLesson(makeLesson(fullContent, [makeProblem({ sort_order: 1 })]));
    expect(pure!.teach).toBeUndefined();
  });
});
