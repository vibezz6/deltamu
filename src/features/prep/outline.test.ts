import { describe, expect, it } from "vitest";
import { getOutline } from "./outline";
import { PREP_TRACK_A, PREP_TRACK_SLUGS, getPrepSittingBySlug } from "@/features/stem/prep";

describe("sitting outlines", () => {
  it("covers all ten Track A sittings with exact titles", () => {
    expect(PREP_TRACK_SLUGS).toHaveLength(10);
    for (const slug of PREP_TRACK_SLUGS) {
      const outline = getOutline(slug);
      expect(outline, slug).not.toBeNull();
      const entry = PREP_TRACK_A.find((row) => row.slug === slug)!;
      expect(outline!.title).toBe(entry.title);
      expect(outline!.n).toBe(entry.n);
    }
  });

  it("exposes nonempty goal/why and exactly three nonempty beats per sitting", () => {
    for (const slug of PREP_TRACK_SLUGS) {
      const outline = getOutline(slug)!;
      expect(outline.goal.length, slug).toBeGreaterThan(20);
      expect(outline.why.length, slug).toBeGreaterThan(20);
      expect(outline.beats, slug).toHaveLength(3);
      for (const beat of outline.beats) {
        expect(beat.title.length, slug).toBeGreaterThan(3);
        expect(beat.takeaway.length, slug).toBeGreaterThan(3);
      }
    }
  });

  it("leaks no Check answers or Try solutions", () => {
    for (const slug of PREP_TRACK_SLUGS) {
      const outline = getOutline(slug)!;
      const lesson = getPrepSittingBySlug(slug)!;
      const text = JSON.stringify(outline);
      const fields = [
        outline.goal,
        outline.why,
        ...outline.beats.flatMap((beat) => [beat.title, beat.takeaway]),
      ];
      for (const choice of lesson.quiz[0].options) {
        expect(fields, `${slug} option ${choice}`).not.toContain(choice);
        if (choice.length > 12) expect(text, slug).not.toContain(choice);
      }
      for (const attempt of lesson.tryIt) {
        if (typeof attempt === "string" || !attempt.solution || attempt.solution.length <= 24) {
          continue;
        }
        const sol = attempt.solution;
        const sharedTemplate = outline.beats.some(
          (beat) => beat.takeaway.includes(sol) || sol.includes(beat.takeaway),
        );
        if (sharedTemplate) continue;
        expect(text, slug).not.toContain(sol);
      }
    }
  });

  it("returns null for unknown or non-Prep slugs", () => {
    expect(getOutline("nope")).toBeNull();
    expect(getOutline("integers-absolute-value")).toBeNull();
  });
});
