// Lesson gates — the single source of truth for STEM lesson step progression.
//
// Extracted from PureSTEMLesson so the engagement-gate rules (you must actually
// do each step before advancing) are pure, testable, and reusable by the step
// components in the decomposed lesson. Behavior is identical to the original
// inline logic.

/** Everything the gates need to decide whether a step is reachable. */
export interface GateState {
  currentStep: number;
  conceptRead: boolean;
  qcShown: boolean;
  qcThinkDone: boolean;
  anyGuidedDone: boolean;
  anyTryDone: boolean;
  allPracticeDone: boolean;
  allQuizDone: boolean;
}

/**
 * Can the learner move to step `s` right now?
 * - Jumping back to any completed/earlier step is always allowed (review).
 * - You can only ever advance one step forward.
 * - Each forward step has an engagement gate that must be satisfied.
 */
export function canAdvanceTo(s: number, g: GateState): boolean {
  if (s <= g.currentStep) return true; // allow jumping back to review
  if (s > g.currentStep + 1) return false;
  if (s === 1 && !g.conceptRead) return false;
  if (s === 2 && !(g.qcShown && g.qcThinkDone)) return false;
  if (s === 3 && !g.anyGuidedDone) return false;
  if (s === 4 && !g.anyTryDone) return false;
  if (s === 5 && !g.allPracticeDone) return false;
  if (s === 6 && !g.allQuizDone) return false;
  return true;
}

/** Human explanation for why step `s` is locked, or undefined if reachable. */
export function getStepDisabledReason(s: number, g: GateState): string | undefined {
  if (canAdvanceTo(s, g)) return undefined;
  if (s > g.currentStep + 1) return "Complete the previous step first";
  if (s === 1 && !g.conceptRead) return "Read the concept and write a one-line summary";
  if (s === 2 && !(g.qcShown && g.qcThinkDone)) return "Answer the quick check first";
  if (s === 3 && !g.anyGuidedDone) return "Attempt at least one guided problem";
  if (s === 4 && !g.anyTryDone) return "Try at least one You Try problem";
  if (s === 5 && !g.allPracticeDone) return "Complete all practice problems";
  if (s === 6 && !g.allQuizDone) return "Answer all quiz questions";
  return "Complete the required steps first";
}
