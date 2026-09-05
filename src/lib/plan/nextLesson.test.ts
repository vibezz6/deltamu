import { describe, it, expect } from "vitest";
import {
  nextUnfinishedLesson,
  nextLessonAfter,
  nextPlayableLesson,
} from "@/lib/plan/nextLesson";

const seq = (...slugs: string[]) => slugs.map((slug) => ({ slug }));

describe("nextUnfinishedLesson", () => {
  it("returns the first lesson when nothing is complete", () => {
    expect(nextUnfinishedLesson(seq("a", "b", "c"), new Set())?.slug).toBe("a");
  });

  it("skips completed lessons in order", () => {
    expect(nextUnfinishedLesson(seq("a", "b", "c"), new Set(["a", "b"]))?.slug).toBe("c");
  });

  it("respects sequence order, not completion order", () => {
    expect(nextUnfinishedLesson(seq("a", "b", "c"), new Set(["b"]))?.slug).toBe("a");
  });

  it("returns null when every lesson is complete", () => {
    expect(nextUnfinishedLesson(seq("a", "b"), new Set(["a", "b"]))).toBeNull();
  });

  it("returns null for an empty sequence", () => {
    expect(nextUnfinishedLesson(seq(), new Set())).toBeNull();
  });
});

describe("nextLessonAfter", () => {
  it("returns the following lesson in catalog order", () => {
    expect(nextLessonAfter(seq("a", "b", "c"), "a")?.slug).toBe("b");
    expect(nextLessonAfter(seq("a", "b", "c"), "b")?.slug).toBe("c");
  });

  it("returns null at the end or for an unknown slug", () => {
    expect(nextLessonAfter(seq("a", "b"), "b")).toBeNull();
    expect(nextLessonAfter(seq("a", "b"), "z")).toBeNull();
    expect(nextLessonAfter(seq(), "a")).toBeNull();
  });
});

describe("nextPlayableLesson", () => {
  it("walks the live catalog when the slug is in it", () => {
    expect(nextPlayableLesson("a", seq("a", "b", "c"), seq("a", "z"))?.slug).toBe("b");
  });

  it("returns null at the end of the live catalog (does not jump to fallback)", () => {
    expect(nextPlayableLesson("c", seq("a", "b", "c"), seq("c", "z"))).toBeNull();
  });

  it("falls back to bundled samples when the catalog is missing or unknown", () => {
    expect(nextPlayableLesson("a", null, seq("a", "z"))?.slug).toBe("z");
    expect(nextPlayableLesson("a", seq(), seq("a", "z"))?.slug).toBe("z");
    expect(nextPlayableLesson("x", seq("a", "b"), seq("x", "y"))?.slug).toBe("y");
  });
});
