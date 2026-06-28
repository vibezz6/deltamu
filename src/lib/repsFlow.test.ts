import { describe, it, expect } from "vitest";
import { repsActionState, repsAllGraded } from "@/lib/repsFlow";

describe("repsFlow", () => {
  it("blocks advancing an ungraded rep", () => {
    const s = repsActionState({ index: 0, total: 4, currentGraded: false, gradedCount: 0 });
    expect(s.enabled).toBe(false);
    expect(s.kind).toBe("grade-first");
    expect(s.reason).toMatch(/self-grade/i);
  });

  it("offers an enabled Next on a graded middle rep", () => {
    const s = repsActionState({ index: 1, total: 4, currentGraded: true, gradedCount: 2 });
    expect(s.enabled).toBe(true);
    expect(s.kind).toBe("next");
    expect(s.label).toMatch(/next rep/i);
  });

  it("THE FIX: last rep graded + all graded → enabled Continue to Prove It", () => {
    const s = repsActionState({ index: 3, total: 4, currentGraded: true, gradedCount: 4 });
    expect(s.kind).toBe("continue");
    expect(s.enabled).toBe(true);
    expect(s.label).toMatch(/continue to prove it/i);
  });

  it("never shows a disabled dead-end Next on the last rep", () => {
    // Last rep, graded: must be a Continue, not a Next.
    const s = repsActionState({ index: 3, total: 4, currentGraded: true, gradedCount: 4 });
    expect(s.kind).not.toBe("next");
  });

  it("last rep graded but an earlier rep skipped (rail jump) → Continue disabled with reason", () => {
    const s = repsActionState({ index: 3, total: 4, currentGraded: true, gradedCount: 2 });
    expect(s.kind).toBe("continue");
    expect(s.enabled).toBe(false);
    expect(s.reason).toMatch(/earlier reps/i);
  });

  it("single-rep block: grading it arms Continue immediately", () => {
    expect(repsActionState({ index: 0, total: 1, currentGraded: false, gradedCount: 0 }).enabled).toBe(false);
    const done = repsActionState({ index: 0, total: 1, currentGraded: true, gradedCount: 1 });
    expect(done.kind).toBe("continue");
    expect(done.enabled).toBe(true);
  });

  it("repsAllGraded", () => {
    expect(repsAllGraded(4, 4)).toBe(true);
    expect(repsAllGraded(3, 4)).toBe(false);
    expect(repsAllGraded(0, 0)).toBe(false);
  });
});
