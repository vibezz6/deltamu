import { describe, expect, it } from "vitest";
import { getSampleLessonBySlug } from "@/features/stem/sampleLessons";
import {
  compileQueue,
  insertMissRep,
  type DeskItem,
} from "@/features/stem/desk/compileQueue";

const integers = getSampleLessonBySlug("integers-absolute-value")!;

describe("compileQueue", () => {
  it("orders teach → worked → try → up to 2 practice reps → checks", () => {
    const queue = compileQueue(integers);
    const kinds = queue.map((item) => item.kind);
    expect(kinds).toEqual([
      "teach",
      "teach",
      "teach",
      "worked",
      "worked",
      "worked",
      "attempt",
      "attempt",
      "attempt",
      "attempt",
      "check",
      "check",
    ]);
  });

  it("does not duplicate quiz[0] as a separate quick check", () => {
    const queue = compileQueue(integers);
    const checks = queue.filter((item): item is Extract<DeskItem, { kind: "check" }> => item.kind === "check");
    expect(checks).toHaveLength(integers.quiz.length);
    expect(checks.map((c) => c.proveItIndex)).toEqual([0, 1]);
    expect(checks[0].quiz.q).toBe(integers.quiz[0].q);
  });

  it("falls back to a single teach beat from concept when teach is missing", () => {
    const queue = compileQueue({
      ...integers,
      teach: undefined,
      concept: "Distance from zero.",
    });
    const teach = queue.filter((item) => item.kind === "teach");
    expect(teach).toHaveLength(1);
    if (teach[0].kind !== "teach") throw new Error("expected teach");
    expect(teach[0].beat.body).toBe("Distance from zero.");
  });

  it("keeps stable ids so a cursor can resume", () => {
    const a = compileQueue(integers).map((item) => item.id);
    const b = compileQueue(integers).map((item) => item.id);
    expect(a).toEqual(b);
    expect(new Set(a).size).toBe(a.length);
  });
});

describe("insertMissRep", () => {
  it("inserts a missed attempt immediately before the first check", () => {
    const base = compileQueue(integers);
    const miss = integers.tryIt[0];
    const next = insertMissRep(base, miss);
    const checkIdx = next.findIndex((item) => item.kind === "check");
    const inserted = next[checkIdx - 1];
    expect(inserted.kind).toBe("attempt");
    if (inserted.kind !== "attempt") throw new Error("expected attempt");
    expect(inserted.source).toBe("rep");
  });

  it("does not queue the same miss twice", () => {
    const base = compileQueue(integers);
    const miss = integers.tryIt[0];
    const once = insertMissRep(base, miss);
    const twice = insertMissRep(once, miss);
    expect(twice).toBe(once);
  });
});
