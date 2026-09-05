import { describe, expect, it } from "vitest";
import { compileQueue } from "@/features/stem/desk/compileQueue";
import { getPlayableLessonBySlug } from "@/features/stem/catalog";
import { LIFE_MATH_LESSONS } from "@/features/stem/lifeMath";

describe("Hours and the rest newcomers", () => {
  it.each(["two-step-story", "find-the-wrong-step"])(
    "queues 4 desk steps and plays unsigned: %s",
    (slug) => {
      const lesson = LIFE_MATH_LESSONS.find((row) => row.slug === slug);
      expect(lesson).not.toBeNull();
      const queue = compileQueue(lesson!);
      expect(queue.map((item) => item.kind)).toEqual([
        "teach",
        "worked",
        "attempt",
        "check",
      ]);
      expect(getPlayableLessonBySlug(slug)).toBe(lesson ?? null);
    },
  );
});
