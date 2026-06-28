// Reps flow — the single source of truth for the Reps stage's action button.
// Ported from the Vite app (v1.0.0-vite) unchanged.
//
// WHY THIS EXISTS:
// The felt bug: after the last rep the inline "Next" was disabled and the real
// "Continue to Prove It" lived elsewhere (often below the fold), so a learner who
// finished could see only a dead control. This pure helper derives exactly one
// action state per situation so the UI can never present a graded-complete reps
// stage without an obvious, enabled way forward.

export interface RepsActionInput {
  /** Current rep index (0-based). */
  index: number;
  /** Total reps in the block. */
  total: number;
  /** Has the current rep been self-graded? */
  currentGraded: boolean;
  /** How many distinct reps have been graded so far. */
  gradedCount: number;
}

export type RepsActionKind = "grade-first" | "next" | "continue";

export interface RepsActionState {
  kind: RepsActionKind;
  label: string;
  enabled: boolean;
  /** One-line reason shown when the action is disabled. */
  reason?: string;
}

const CONTINUE_LABEL = "Continue to Prove It →";
const NEXT_LABEL = "Next rep →";

export function repsAllGraded(gradedCount: number, total: number): boolean {
  return total > 0 && gradedCount >= total;
}

/**
 * Derive the Reps action button. Invariants:
 * - You cannot advance a rep you haven't graded (forces deliberate self-report).
 * - On the LAST rep, once everything is graded, the action becomes an ENABLED
 *   "Continue to Prove It" — never a disabled "Next".
 */
export function repsActionState({ index, total, currentGraded, gradedCount }: RepsActionInput): RepsActionState {
  const isLast = index >= total - 1;

  if (!currentGraded) {
    return {
      kind: "grade-first",
      label: isLast ? CONTINUE_LABEL : NEXT_LABEL,
      enabled: false,
      reason: "Self-grade this rep first.",
    };
  }

  if (!isLast) {
    return { kind: "next", label: NEXT_LABEL, enabled: true };
  }

  // Last rep, graded. Continue is enabled only when every rep is graded
  // (covers the rail-jump edge where an earlier rep was skipped).
  const allGraded = repsAllGraded(gradedCount, total);
  return {
    kind: "continue",
    label: CONTINUE_LABEL,
    enabled: allGraded,
    reason: allGraded ? undefined : "Some earlier reps still need grading.",
  };
}
