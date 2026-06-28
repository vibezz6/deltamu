import { describe, it, expect } from "vitest";
import { useLessonMachine, STEP_LABELS, TOTAL_STEPS } from "./useLessonMachine";
import { canAdvanceTo, type GateState } from "@/lib/lessonGates";

/**
 * useLessonMachine — the single owner of Simple Mode session state/transitions,
 * extracted behaviour-identically from PureSTEMLesson (V3 Phase 1).
 *
 * The environment here is `node` (no DOM / testing-library), matching the rest
 * of the suite, so this file locks the *contracts* the machine guarantees:
 *  - the 7-stage shape that must stay 1:1 with the Spine / simple-step-ribbon, and
 *  - the forward engagement-gate sequence the machine drives (paper-first).
 * Full hook-render coverage (a real session walk) lives in the e2e specs
 * (simple-session-walk + simple-stem-block).
 */
describe("useLessonMachine", () => {
  it("exports the hook as a function", () => {
    expect(typeof useLessonMachine).toBe("function");
  });

  it("defines exactly 7 stages, 1:1 with the Spine / simple-step-ribbon", () => {
    expect(TOTAL_STEPS).toBe(7);
    expect(STEP_LABELS).toHaveLength(7);
    // STEP_LABELS index N must correspond to ribbon node N (the e2e contract).
    expect(STEP_LABELS).toEqual([
      "Learn",
      "Check",
      "Guided",
      "You-try",
      "Reps",
      "Prove it",
      "Lock in",
    ]);
  });

  it("gates the forward path one engagement flag at a time (paper-first)", () => {
    // Walk the frontier: at each step, the next stage is locked until that
    // stage's engagement flag is set. Mirrors the machine's advance semantics.
    const base: GateState = {
      currentStep: 0,
      conceptRead: false,
      qcShown: false,
      qcThinkDone: false,
      anyGuidedDone: false,
      anyTryDone: false,
      allPracticeDone: false,
      allQuizDone: false,
    };

    // Learn → Check requires the concept to be restated.
    expect(canAdvanceTo(1, base)).toBe(false);
    expect(canAdvanceTo(1, { ...base, conceptRead: true })).toBe(true);

    // Check → Guided requires the quick check answered + think-dwell done.
    const atCheck: GateState = { ...base, currentStep: 1, conceptRead: true };
    expect(canAdvanceTo(2, atCheck)).toBe(false);
    expect(canAdvanceTo(2, { ...atCheck, qcShown: true, qcThinkDone: true })).toBe(true);

    // Guided → You-try requires at least one guided attempt.
    const atGuided: GateState = { ...atCheck, currentStep: 2, qcShown: true, qcThinkDone: true };
    expect(canAdvanceTo(3, atGuided)).toBe(false);
    expect(canAdvanceTo(3, { ...atGuided, anyGuidedDone: true })).toBe(true);

    // You-try → Reps requires at least one independent attempt.
    const atTry: GateState = { ...atGuided, currentStep: 3, anyGuidedDone: true };
    expect(canAdvanceTo(4, atTry)).toBe(false);
    expect(canAdvanceTo(4, { ...atTry, anyTryDone: true })).toBe(true);

    // Reps → Prove it requires every rep self-reported.
    const atReps: GateState = { ...atTry, currentStep: 4, anyTryDone: true };
    expect(canAdvanceTo(5, atReps)).toBe(false);
    expect(canAdvanceTo(5, { ...atReps, allPracticeDone: true })).toBe(true);

    // Prove it → Lock in requires all questions answered.
    const atProve: GateState = { ...atReps, currentStep: 5, allPracticeDone: true };
    expect(canAdvanceTo(6, atProve)).toBe(false);
    expect(canAdvanceTo(6, { ...atProve, allQuizDone: true })).toBe(true);
  });

  it("never lets the learner skip ahead more than one stage", () => {
    const g: GateState = {
      currentStep: 0,
      conceptRead: true,
      qcShown: true,
      qcThinkDone: true,
      anyGuidedDone: true,
      anyTryDone: true,
      allPracticeDone: true,
      allQuizDone: true,
    };
    // Even with every flag set, you can only reach currentStep + 1.
    expect(canAdvanceTo(2, g)).toBe(false);
    expect(canAdvanceTo(1, g)).toBe(true);
    // Jumping back to a completed stage is always allowed (review).
    expect(canAdvanceTo(0, { ...g, currentStep: 4 })).toBe(true);
  });
});
