import { describe, it, expect } from "vitest";
import { canAdvanceTo, getStepDisabledReason, type GateState } from "@/lib/lessonGates";

/** A gate state with all engagement flags satisfied. */
function allDone(currentStep: number): GateState {
  return {
    currentStep,
    conceptRead: true,
    qcShown: true,
    qcThinkDone: true,
    anyGuidedDone: true,
    anyTryDone: true,
    allPracticeDone: true,
    allQuizDone: true,
  };
}

/** A gate state with nothing done yet. */
function nothingDone(currentStep: number): GateState {
  return {
    currentStep,
    conceptRead: false,
    qcShown: false,
    qcThinkDone: false,
    anyGuidedDone: false,
    anyTryDone: false,
    allPracticeDone: false,
    allQuizDone: false,
  };
}

describe("lessonGates", () => {
  it("always allows jumping back to earlier/current steps", () => {
    const g = nothingDone(3);
    expect(canAdvanceTo(0, g)).toBe(true);
    expect(canAdvanceTo(2, g)).toBe(true);
    expect(canAdvanceTo(3, g)).toBe(true);
  });

  it("never allows skipping more than one step forward", () => {
    const g = allDone(1);
    expect(canAdvanceTo(3, g)).toBe(false);
    expect(getStepDisabledReason(3, g)).toBe("Complete the previous step first");
  });

  it("gates step 1 on conceptRead", () => {
    const g = { ...nothingDone(0) };
    expect(canAdvanceTo(1, g)).toBe(false);
    expect(getStepDisabledReason(1, g)).toContain("one-line summary");
    g.conceptRead = true;
    expect(canAdvanceTo(1, g)).toBe(true);
    expect(getStepDisabledReason(1, g)).toBeUndefined();
  });

  it("gates step 2 on quick-check shown AND think-done", () => {
    const g = { ...nothingDone(1), qcShown: true, qcThinkDone: false };
    expect(canAdvanceTo(2, g)).toBe(false);
    expect(getStepDisabledReason(2, g)).toContain("quick check");
    g.qcThinkDone = true;
    expect(canAdvanceTo(2, g)).toBe(true);
  });

  it("gates step 3 on a guided attempt", () => {
    const g = nothingDone(2);
    expect(canAdvanceTo(3, g)).toBe(false);
    expect(getStepDisabledReason(3, g)).toContain("guided");
    g.anyGuidedDone = true;
    expect(canAdvanceTo(3, g)).toBe(true);
  });

  it("gates step 4 on a You Try attempt", () => {
    const g = nothingDone(3);
    expect(canAdvanceTo(4, g)).toBe(false);
    g.anyTryDone = true;
    expect(canAdvanceTo(4, g)).toBe(true);
  });

  it("gates step 5 on all practice done", () => {
    const g = nothingDone(4);
    expect(canAdvanceTo(5, g)).toBe(false);
    g.allPracticeDone = true;
    expect(canAdvanceTo(5, g)).toBe(true);
  });

  it("gates step 6 on all quiz done", () => {
    const g = nothingDone(5);
    expect(canAdvanceTo(6, g)).toBe(false);
    expect(getStepDisabledReason(6, g)).toContain("quiz");
    g.allQuizDone = true;
    expect(canAdvanceTo(6, g)).toBe(true);
  });

  it("reachable steps have no disabled reason", () => {
    const g = allDone(5);
    expect(getStepDisabledReason(6, g)).toBeUndefined();
  });
});
