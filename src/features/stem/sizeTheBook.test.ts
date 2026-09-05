import { describe, expect, it } from "vitest";
import { compileQueue } from "@/features/stem/desk/compileQueue";
import { SIZE_THE_BOOK_SLUGS } from "@/lib/plan/topics";
import { SIZE_THE_BOOK_LESSONS, getSizeTheBookLessonBySlug } from "@/features/stem/sizeTheBook";
import { getPlayableLessonBySlug } from "@/features/stem/catalog";

describe("Size the book", () => {
  it("has twenty sittings covering the ticket", () => {
    expect(SIZE_THE_BOOK_SLUGS).toHaveLength(20);
    expect(new Set(SIZE_THE_BOOK_LESSONS.map((lesson) => lesson.slug))).toEqual(
      new Set(SIZE_THE_BOOK_SLUGS),
    );
    expect(SIZE_THE_BOOK_SLUGS.map((slug) => getSizeTheBookLessonBySlug(slug)?.slug)).toEqual([
      ...SIZE_THE_BOOK_SLUGS,
    ]);
  });

  it("queues one idea, one worked, one try, one check", () => {
    for (const lesson of SIZE_THE_BOOK_LESSONS) {
      const queue = compileQueue(lesson);
      expect(queue.map((item) => item.kind)).toEqual(["teach", "worked", "attempt", "check"]);
    }
  });

  it("plays unsigned via sample win", () => {
    for (const slug of SIZE_THE_BOOK_SLUGS) {
      const playable = getPlayableLessonBySlug(slug);
      expect(playable).not.toBeNull();
      expect(playable).toBe(getSizeTheBookLessonBySlug(slug));
    }
  });

  it("points-times-value traps MNQ $65", () => {
    const quiz = getSizeTheBookLessonBySlug("points-times-value")!.quiz[0];
    expect(quiz.options[quiz.correct]).toBe("$6.50");
    expect(quiz.options).toContain("$65");
  });

  it("size-from-risk traps 1.538, 4 MNQ, and 1 MNQ", () => {
    const quiz = getSizeTheBookLessonBySlug("size-from-risk")!.quiz[0];
    expect(quiz.options[quiz.correct]).toMatch(/4 contracts/);
    expect(quiz.options).toContain("1.538 contracts");
    expect(quiz.options).toContain("4 MNQ");
    expect(quiz.options).toContain("1 MNQ ($65)");
  });

  it("r-multiples traps 2% of the book and of the nano", () => {
    const quiz = getSizeTheBookLessonBySlug("r-multiples")!.quiz[0];
    expect(quiz.options[quiz.correct]).toBe("$60");
    expect(quiz.options).toContain("2% of the nano");
    expect(quiz.options).toContain("2% of a $4k book ($80)");
  });

  it("risk-percent-of-account traps 30% and 2%", () => {
    const quiz = getSizeTheBookLessonBySlug("risk-percent-of-account")!.quiz[0];
    expect(quiz.options[quiz.correct]).toMatch(/0\.75%/);
    expect(quiz.options.join(" ")).toMatch(/30%/);
    expect(quiz.options.join(" ")).toMatch(/2%/);
  });

  it("expected-value traps sizing up after losses", () => {
    const quiz = getSizeTheBookLessonBySlug("expected-value")!.quiz[0];
    expect(quiz.options[quiz.correct]).toMatch(/1\/3/);
    expect(quiz.options.join(" ")).toMatch(/size up/i);
  });

  it("legal-tick rejects rounding 32.25", () => {
    const quiz = getSizeTheBookLessonBySlug("legal-tick")!.quiz[0];
    expect(quiz.options[quiz.correct]).toMatch(/no trade/i);
    expect(quiz.options.join(" ")).toMatch(/round to 32\.50/i);
  });

  it("ticket-go is AND of every gate", () => {
    const quiz = getSizeTheBookLessonBySlug("ticket-go")!.quiz[0];
    expect(quiz.options[quiz.correct]).toMatch(/4 NNQ/);
    expect(quiz.options).toContain("2 NES @ 32.50 ($32.50)");
    expect(quiz.options).toContain("4 MNQ @ 32.50");
    expect(quiz.options).toContain("1.538 NNQ");
  });

  it("each idea beat has a one-line formula to copy", () => {
    for (const lesson of SIZE_THE_BOOK_LESSONS) {
      const queue = compileQueue(lesson);
      const teach = queue[0];
      expect(teach.kind).toBe("teach");
      if (teach.kind !== "teach") throw new Error("expected teach");
      expect(teach.beat.takeaway?.length).toBeGreaterThan(0);
      expect(teach.beat.body).toMatch(/Write:/);
    }
  });
});
