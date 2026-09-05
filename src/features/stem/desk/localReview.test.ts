import { describe, expect, it } from "vitest";
import { nextSchedule, nextScheduleAfterMiss } from "@/features/stem/srs";
import type { CursorStore } from "@/features/stem/desk/cursor";
import type { LessonCompletion } from "@/features/stem/desk/types";
import type { PureLesson } from "@/features/stem/sampleLessons";
import {
  dueLocalReviews,
  dueLocalReviewsInSubject,
  emptyReviewQueue,
  parseLocalReview,
  readLocalReview,
  recordLocalMisses,
  recordLocalVerdict,
  serializeLocalReview,
  type LocalReviewItem,
} from "@/features/stem/desk/localReview";
import { subjectForLessonSlug } from "@/lib/plan/topics";

function memoryStore(seed: Record<string, string> = {}): CursorStore {
  const data = { ...seed };
  return {
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
    removeItem: (key) => {
      delete data[key];
    },
  };
}

const lesson = {
  slug: "integers-absolute-value",
  title: "Integers & Absolute Value",
  quiz: [
    {
      q: "$|-9|$ equals?",
      options: ["-9", "9", "0", "18"],
      correct: 1,
      explain: "Absolute value is distance from zero: 9.",
    },
    {
      q: "$-4 + 6 - (-2) =$ ?",
      options: ["0", "4", "8", "-8"],
      correct: 1,
      explain: "Signs.",
    },
  ],
} as PureLesson;

function completion(misses: number[], understood: boolean | null = null): LessonCompletion {
  return {
    timeSpentSeconds: 30,
    scorePercent: 0,
    attempts: lesson.quiz.map((_, i) => ({
      proveItIndex: i,
      isCorrect: !misses.includes(i),
      selected: misses.includes(i) ? 0 : 1,
      confidence: null,
      mistakeType: misses.includes(i) ? "attention" : null,
      understood: misses.includes(i) ? understood : null,
    })),
  };
}

describe("parseLocalReview", () => {
  it("reads JSON and cookie encodings", () => {
    const queue = {
      v: 1 as const,
      items: [
        {
          id: "integers-absolute-value#0",
          slug: "integers-absolute-value",
          lessonTitle: "Integers",
          prompt: "|-9|",
          choices: ["-9", "9"],
          correct: 1,
          explain: "Distance.",
          dueAt: 10,
          streak: 0,
          intervalDays: 1,
        },
      ],
    };
    expect(parseLocalReview(queue)).toEqual(queue);
    expect(parseLocalReview(serializeLocalReview(queue))).toEqual(queue);
    expect(parseLocalReview("nope")).toBeNull();
    expect(parseLocalReview(null)).toBeNull();
  });
});

describe("recordLocalMisses", () => {
  it("persists only missed checks as due now", () => {
    const store = memoryStore();
    const now = 1_000_000;
    const queue = recordLocalMisses(lesson, completion([0]), store, now);
    expect(queue.items).toHaveLength(1);
    expect(queue.items[0]).toMatchObject({
      id: "integers-absolute-value#0",
      prompt: "$|-9|$ equals?",
      choices: ["-9", "9", "0", "18"],
      explain: "Absolute value is distance from zero: 9.",
      dueAt: now,
      streak: 0,
    });
    expect(dueLocalReviews(queue, now)).toHaveLength(1);
    expect(dueLocalReviews(queue, now - 1)).toHaveLength(0);
    expect(readLocalReview(store).items).toHaveLength(1);
  });

  it("schedules an understood miss for later, not now", () => {
    const store = memoryStore();
    const now = 1_500_000;
    const queue = recordLocalMisses(lesson, completion([0], true), store, now);
    const expected = nextScheduleAfterMiss(0, true, now);
    expect(queue.items[0]?.dueAt).toBe(expected.dueAt);
    expect(dueLocalReviews(queue, now)).toHaveLength(0);
  });

  it("ignores correct checks and missing quiz rows", () => {
    const store = memoryStore();
    expect(recordLocalMisses(lesson, completion([]), store, 1).items).toEqual([]);
    const emptyQuiz = { ...lesson, quiz: [] };
    expect(recordLocalMisses(emptyQuiz, completion([0]), store, 1).items).toEqual([]);
  });
});

describe("recordLocalVerdict", () => {
  it("reschedules with nextSchedule and drops a mastered item", () => {
    const store = memoryStore();
    const now = 2_000_000;
    recordLocalMisses(lesson, completion([0]), store, now);
    const after = recordLocalVerdict("integers-absolute-value#0", true, store, now);
    const expected = nextSchedule(0, true, now);
    expect(after.items[0]?.dueAt).toBe(expected.dueAt);
    expect(after.items[0]?.streak).toBe(expected.streak);
    expect(dueLocalReviews(after, now)).toHaveLength(0);

    let queue = after;
    for (let i = 0; i < 3; i++) {
      queue = recordLocalVerdict("integers-absolute-value#0", true, store, now);
    }
    expect(queue.items).toEqual([]);
    expect(emptyReviewQueue()).toEqual({ v: 1, items: [] });
  });

  it("resets a shaky verdict to the shortest interval", () => {
    const store = memoryStore();
    const now = 3_000_000;
    recordLocalMisses(lesson, completion([0]), store, now);
    recordLocalVerdict("integers-absolute-value#0", true, store, now);
    const shaky = recordLocalVerdict("integers-absolute-value#0", false, store, now);
    const expected = nextSchedule(1, false, now);
    expect(shaky.items[0]?.streak).toBe(0);
    expect(shaky.items[0]?.dueAt).toBe(expected.dueAt);
  });
});

describe("dueLocalReviewsInSubject", () => {
  const item = (
    slug: string,
    dueAt: number,
  ): LocalReviewItem => ({
    id: `${slug}#0`,
    slug,
    lessonTitle: slug,
    prompt: "q",
    choices: ["a", "b"],
    correct: 0,
    explain: "",
    dueAt,
    streak: 0,
    intervalDays: 1,
  });

  const queue = {
    v: 1 as const,
    items: [item("english-i-am", 1), item("integers-absolute-value", 1)],
  };

  it("does not let English misses steal a math Continue door", () => {
    expect(
      dueLocalReviewsInSubject(queue, "points-times-value", 10, subjectForLessonSlug).map(
        (row) => row.slug,
      ),
    ).toEqual(["integers-absolute-value"]);
  });

  it("keeps English due items when last sitting was English", () => {
    expect(
      dueLocalReviewsInSubject(queue, "english-i-am", 10, subjectForLessonSlug).map((row) => row.slug),
    ).toEqual(["english-i-am"]);
  });

  it("defaults to math on a clean start", () => {
    expect(
      dueLocalReviewsInSubject(queue, null, 10, subjectForLessonSlug).map((row) => row.slug),
    ).toEqual(["integers-absolute-value"]);
  });
});
