import { describe, it, expect } from "vitest";
import {
  canAdvanceTo,
  getStepDisabledReason,
  type GateState,
} from "@/features/stem/lessonGates";

const base = (over: Partial<GateState> = {}): GateState => ({
  currentStep: 1,
  conceptRead: false,
  qcShown: false,
  qcThinkDone: false,
  anyGuidedDone: false,
  anyTryDone: false,
  allPracticeDone: false,
  allQuizDone: false,
  ...over,
});

describe("canAdvanceTo", () => {
  it("always allows jumping back to an earlier / current step (review)", () => {
    const g = base({ currentStep: 4 });
    expect(canAdvanceTo(4, g)).toBe(true);
    expect(canAdvanceTo(2, g)).toBe(true);
    expect(canAdvanceTo(0, g)).toBe(true);
  });

  it("never allows skipping more than one step forward", () => {
    const ready = base({ currentStep: 1, qcShown: true, qcThinkDone: true });
    expect(canAdvanceTo(3, ready)).toBe(false);
    expect(canAdvanceTo(5, ready)).toBe(false);
  });

  it("gates step 1 on reading the concept", () => {
    expect(canAdvanceTo(1, base({ currentStep: 0, conceptRead: false }))).toBe(false);
    expect(canAdvanceTo(1, base({ currentStep: 0, conceptRead: true }))).toBe(true);
  });

  it("gates step 2 on the quick check (shown AND think-done)", () => {
    expect(canAdvanceTo(2, base({ currentStep: 1, qcShown: true, qcThinkDone: false }))).toBe(false);
    expect(canAdvanceTo(2, base({ currentStep: 1, qcShown: false, qcThinkDone: true }))).toBe(false);
    expect(canAdvanceTo(2, base({ currentStep: 1, qcShown: true, qcThinkDone: true }))).toBe(true);
  });

  it("gates each later forward step on its engagement signal", () => {
    expect(canAdvanceTo(3, base({ currentStep: 2, anyGuidedDone: false }))).toBe(false);
    expect(canAdvanceTo(3, base({ currentStep: 2, anyGuidedDone: true }))).toBe(true);
    expect(canAdvanceTo(4, base({ currentStep: 3, anyTryDone: false }))).toBe(false);
    expect(canAdvanceTo(4, base({ currentStep: 3, anyTryDone: true }))).toBe(true);
    expect(canAdvanceTo(5, base({ currentStep: 4, allPracticeDone: false }))).toBe(false);
    expect(canAdvanceTo(5, base({ currentStep: 4, allPracticeDone: true }))).toBe(true);
    expect(canAdvanceTo(6, base({ currentStep: 5, allQuizDone: false }))).toBe(false);
    expect(canAdvanceTo(6, base({ currentStep: 5, allQuizDone: true }))).toBe(true);
  });
});

describe("getStepDisabledReason", () => {
  it("is undefined when the step is reachable (incl. jumping back)", () => {
    expect(
      getStepDisabledReason(2, base({ currentStep: 1, qcShown: true, qcThinkDone: true })),
    ).toBeUndefined();
    expect(getStepDisabledReason(1, base({ currentStep: 4 }))).toBeUndefined();
  });

  it("explains a too-far-forward jump", () => {
    expect(getStepDisabledReason(4, base({ currentStep: 1 }))).toBe(
      "Complete the previous step first",
    );
  });

  it("explains each unmet engagement gate", () => {
    expect(getStepDisabledReason(1, base({ currentStep: 0, conceptRead: false }))).toBe(
      "Read the concept and write a one-line summary",
    );
    expect(getStepDisabledReason(2, base({ currentStep: 1, qcShown: false }))).toBe(
      "Answer the quick check first",
    );
    expect(getStepDisabledReason(3, base({ currentStep: 2 }))).toBe(
      "Attempt at least one guided problem",
    );
    expect(getStepDisabledReason(4, base({ currentStep: 3 }))).toBe(
      "Try at least one You Try problem",
    );
    expect(getStepDisabledReason(5, base({ currentStep: 4 }))).toBe(
      "Complete all practice problems",
    );
    expect(getStepDisabledReason(6, base({ currentStep: 5 }))).toBe(
      "Answer all quiz questions",
    );
  });
});
