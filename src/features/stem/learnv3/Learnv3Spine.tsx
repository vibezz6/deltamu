import { cn } from "@/lib/cn";

/**
 * Learnv3Spine — the reconceived 5-movement rail (parallel to the 7-node
 * StageRail used by default Simple Mode). Ported from the Vite app (v1.0.0-vite).
 * The 7 internal stages are re-cut into 5 felt MOVEMENTS — but study (Watch)
 * and retrieval (Try) stay DISTINCT:
 *
 *   Meet (Learn+Check) · Watch (Guided) · Try (You-try) · Drill (Reps) · Prove+Lock
 *
 * The learning machine still owns all 7 internal steps + gates; this only
 * re-presents them. Reuses the spine CSS (.simple-step-ribbon / .rail-seg) but
 * carries its OWN testid ("learnv3-spine") so it never collides with the
 * 7-node contract of the default mode.
 */

const MOVEMENTS = ["Meet", "Watch", "Try", "Drill", "Prove · Lock"] as const;
// internal step (0..6) → movement index (0..4)
const STEP_TO_MOVEMENT = [0, 0, 1, 2, 3, 4, 4] as const;
// movement index → its FIRST internal step (jump target)
const MOVEMENT_TO_FIRST_STEP = [0, 2, 3, 4, 5] as const;

interface Props {
  /** Current internal step (0..6) from useLessonMachine. */
  currentStep: number;
  /** Whether the learner may jump to internal step `i` right now. */
  canAdvanceTo: (i: number) => boolean;
  /** Jump to internal step `i` (caller enforces gating). */
  onJump: (i: number) => void;
  /** Internal step that just completed — drives a one-shot pulse. */
  recentlyCompletedStep: number | null;
  /** Human reason a locked step can't be reached (tooltip). */
  disabledReason: (i: number) => string | undefined;
}

export function Learnv3Spine({
  currentStep,
  canAdvanceTo,
  onJump,
  recentlyCompletedStep,
  disabledReason,
}: Props) {
  const currentMovement = STEP_TO_MOVEMENT[Math.min(Math.max(currentStep, 0), 6)] ?? 0;
  const recentMovement =
    recentlyCompletedStep != null ? STEP_TO_MOVEMENT[Math.min(Math.max(recentlyCompletedStep, 0), 6)] : null;

  return (
    <div className="simple-rail-wrap mb-6">
      <div className="simple-rail-head">
        <span className="simple-rail-stepnum">
          Movement {Math.min(currentMovement + 1, MOVEMENTS.length)} of {MOVEMENTS.length}
        </span>
        <span className="simple-rail-stepname">{MOVEMENTS[currentMovement]}</span>
      </div>
      <div className="simple-step-ribbon" aria-label="Session progress" data-testid="learnv3-spine">
        {MOVEMENTS.map((label, m) => {
          const firstStep = MOVEMENT_TO_FIRST_STEP[m];
          const can = canAdvanceTo(firstStep);
          const isDone = currentMovement > m;
          const isCurrent = currentMovement === m;
          const isFutureGated = !can && m > currentMovement;
          return (
            <button
              key={label}
              className={cn(
                "rail-seg",
                isDone && "done",
                recentMovement === m && "seg-completing",
                isCurrent && "current",
                isFutureGated && "locked",
              )}
              data-shortcut={String(m + 1)}
              onClick={() => {
                if (can && !isCurrent) onJump(firstStep);
              }}
              disabled={isFutureGated}
              aria-disabled={isFutureGated}
              aria-current={isCurrent ? "step" : undefined}
              aria-label={`${label}${isDone ? " — done" : isCurrent ? " — current" : ""}${isFutureGated ? " (locked)" : ""}`}
              title={isFutureGated ? disabledReason(firstStep) : label}
            >
              <span className="rail-seg-bar" />
              <span className="rail-seg-label">{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
