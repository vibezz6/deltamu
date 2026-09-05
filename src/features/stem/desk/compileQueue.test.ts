import { describe, expect, it } from "vitest";
import { getSampleLessonBySlug } from "@/features/stem/sampleLessons";
import {
  compileQueue,
  insertMissRep,
  type DeskItem,
} from "@/features/stem/desk/compileQueue";

const integers = getSampleLessonBySlug("integers-absolute-value")!;

describe("compileQueue", () => {
  it("orders one idea, one worked, one try, one check", () => {
    const queue = compileQueue(integers);
    expect(queue.map((item) => item.kind)).toEqual(["teach", "worked", "attempt", "check"]);
    expect(queue.filter((item) => item.kind === "attempt" && item.source === "rep")).toHaveLength(0);
    expect(queue.findIndex((item) => item.kind === "attempt")).toBe(2);
  });

  it("lifts a later-beat visual onto the shown idea when beat 0 has none", () => {
    const queue = compileQueue({
      ...integers,
      teach: [
        {
          title: "Definition only",
          body: "Integers are whole numbers and their negatives.",
          example: { problem: "-2, 0, 7", result: "all integers" },
        },
        {
          title: "Distance",
          body: "Absolute value is how far from zero.",
          visual: {
            kind: "numberline",
            min: -10,
            max: 2,
            marks: [{ at: -9, label: "-9", tone: "accent" }],
            segment: { from: -9, to: 0 },
          },
        },
      ],
    });
    const teach = queue[0];
    expect(teach.kind).toBe("teach");
    if (teach.kind !== "teach") throw new Error("expected teach");
    expect(teach.beat.title).toBe("Definition only");
    expect(teach.beat.visual).toEqual({
      kind: "numberline",
      min: -10,
      max: 2,
      marks: [{ at: -9, label: "-9", tone: "accent" }],
      segment: { from: -9, to: 0 },
    });
  });

  it("keeps beat 0 when it already has the picture", () => {
    const pictured = integers.teach!.find((beat) => beat.visual)!;
    const queue = compileQueue({
      ...integers,
      teach: [pictured, { body: "Later unused beat." }],
    });
    const teach = queue[0];
    expect(teach.kind).toBe("teach");
    if (teach.kind !== "teach") throw new Error("expected teach");
    expect(teach.beat).toEqual(pictured);
  });

  it("integers sitting teaches distance from zero, with the picture in view", () => {
    const queue = compileQueue(integers);
    const teach = queue[0];
    expect(teach.kind).toBe("teach");
    if (teach.kind !== "teach") throw new Error("expected teach");
    expect(teach.beat.visual?.kind).toBe("numberline");
    expect(`${teach.beat.title ?? ""} ${teach.beat.body}`).toMatch(/distance|absolute/i);
    const worked = queue[1];
    expect(worked.kind).toBe("worked");
    if (worked.kind !== "worked") throw new Error("expected worked");
    expect(worked.example.problem).toMatch(/\|/);
  });

  it("keeps only quiz[0] as tonight's check", () => {
    const queue = compileQueue(integers);
    const checks = queue.filter((item): item is Extract<DeskItem, { kind: "check" }> => item.kind === "check");
    expect(checks).toHaveLength(1);
    expect(checks[0].proveItIndex).toBe(0);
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
