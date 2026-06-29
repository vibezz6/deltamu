import { describe, it, expect } from "vitest";
import { repsActionState, repsAllGraded } from "@/features/stem/repsFlow";

describe("repsAllGraded", () => {
  it("is false for an empty block and true once all are graded", () => {
    expect(repsAllGraded(0, 0)).toBe(false);
    expect(repsAllGraded(2, 3)).toBe(false);
    expect(repsAllGraded(3, 3)).toBe(true);
    expect(repsAllGraded(4, 3)).toBe(true);
  });
});

describe("repsActionState", () => {
  it("forces grading the current rep before any advance (disabled)", () => {
    const s = repsActionState({ index: 0, total: 3, currentGraded: false, gradedCount: 0 });
    expect(s.kind).toBe("grade-first");
    expect(s.enabled).toBe(false);
    expect(s.label).toBe("Next rep →");
    expect(s.reason).toMatch(/self-grade/i);
  });

  it("reads 'Continue', not 'Next', on the last (still-ungraded) rep", () => {
    const s = repsActionState({ index: 2, total: 3, currentGraded: false, gradedCount: 2 });
    expect(s.kind).toBe("grade-first");
    expect(s.enabled).toBe(false);
    expect(s.label).toBe("Continue to Prove It →");
  });

  it("enables Next on a graded, non-last rep", () => {
    const s = repsActionState({ index: 0, total: 3, currentGraded: true, gradedCount: 1 });
    expect(s).toMatchObject({ kind: "next", label: "Next rep →", enabled: true });
  });

  it("enables Continue on the last rep once every rep is graded", () => {
    const s = repsActionState({ index: 2, total: 3, currentGraded: true, gradedCount: 3 });
    expect(s).toMatchObject({ kind: "continue", label: "Continue to Prove It →", enabled: true });
    expect(s.reason).toBeUndefined();
  });

  it("keeps Continue disabled when an earlier rep was skipped (rail-jump edge)", () => {
    const s = repsActionState({ index: 2, total: 3, currentGraded: true, gradedCount: 2 });
    expect(s.kind).toBe("continue");
    expect(s.enabled).toBe(false);
    expect(s.reason).toMatch(/earlier reps/i);
  });
});
