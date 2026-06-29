import { describe, it, expect } from "vitest";
import {
  nextUnfinishedLesson,
  topicEntryLessonSlug,
  lessonHref,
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

describe("topicEntryLessonSlug", () => {
  it("points at the first unfinished lesson in the topic", () => {
    expect(topicEntryLessonSlug(seq("x", "y"), new Set(["x"]))).toBe("y");
  });

  it("falls back to the first lesson when the topic is fully complete", () => {
    expect(topicEntryLessonSlug(seq("x", "y"), new Set(["x", "y"]))).toBe("x");
  });

  it("uses the first lesson when there is no progress", () => {
    expect(topicEntryLessonSlug(seq("x", "y"), new Set())).toBe("x");
  });

  it("returns null when the topic has no lessons", () => {
    expect(topicEntryLessonSlug(seq(), new Set())).toBeNull();
  });
});

describe("lessonHref", () => {
  it("builds a deep link from a slug", () => {
    expect(lessonHref("fractions-basics")).toBe("/learn/fractions-basics");
  });

  it("falls back to the generic catalog when there is no slug", () => {
    expect(lessonHref(null)).toBe("/learn");
    expect(lessonHref(undefined)).toBe("/learn");
    expect(lessonHref("")).toBe("/learn");
  });
});
