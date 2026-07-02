import { describe, it, expect } from "vitest";
import { canAdvanceTo, type GateState } from "@/features/stem/lessonGates";
import { stepForShortcut, TOTAL_STEPS, STEP_LABELS } from "@/features/stem/useLessonMachine";

/**
 * WI-7 B1 — after the learnv3 flag was deleted, the deep-work player ships ONE
 * model: the 7-node StageRail with a digit→(step-1) number-key mapping. These
 * pin the contract the crown-jewel ribbon e2e (simple-step-ribbon.spec.ts)
 * relies on, and guard against a regression back to the old 5-movement mapping
 * (which sent digit 2 → internal step 2 instead of step 1).
 */

const fresh: GateState = {
  currentStep: 1,
  conceptRead: false,
  qcShown: false,
  qcThinkDone: false,
  anyGuidedDone: false,
  anyTryDone: false,
  allPracticeDone: false,
  allQuizDone: false,
};

describe("WI-7 B1 — the 7-step model survives the learnv3 removal", () => {
  it("ships exactly 6 internal steps with 6 labels (the ribbon contract, Batch C fixed)", () => {
    expect(TOTAL_STEPS).toBe(6);
    expect(STEP_LABELS).toHaveLength(6);
  });

  it("maps a pressed number-key (1..7) straight to internal step N-1", () => {
    expect(stepForShortcut(1)).toBe(0);
    expect(stepForShortcut(2)).toBe(1); // the deleted movement map sent this to 2
    expect(stepForShortcut(3)).toBe(2);
    expect(stepForShortcut(7)).toBe(6);
  });

  it("covers every rail node, one-to-one, in order", () => {
    const targets = Array.from({ length: TOTAL_STEPS }, (_, i) => stepForShortcut(i + 1));
    expect(targets).toEqual([0, 1, 2, 3, 4, 5]);
  });
});

describe("WI-7 B1 — shortcut jumps still obey the engagement gates", () => {
  it("digit 1 (→ step 0) is always allowed as a back-jump to review", () => {
    expect(canAdvanceTo(stepForShortcut(1), fresh)).toBe(true);
  });

  it("digit 3 (→ step 2) stays locked until the quick check is done", () => {
    expect(canAdvanceTo(stepForShortcut(3), fresh)).toBe(false);
    expect(
      canAdvanceTo(stepForShortcut(3), { ...fresh, qcShown: true, qcThinkDone: true }),
    ).toBe(true);
  });
});
