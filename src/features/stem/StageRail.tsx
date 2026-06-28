import { cn } from "@/lib/cn";

interface StageRailProps {
  /** Ordered stage labels (e.g. Learn · Check · Guided · …). */
  labels: string[];
  /** Current stage index (0-based, matches the lesson's currentStep model). */
  currentStep: number;
  totalSteps: number;
  /** Whether the learner may jump to stage index `i` right now. */
  canAdvanceTo: (i: number) => boolean;
  /** Jump to stage index `i` (caller enforces gating via canAdvanceTo). */
  onJump: (i: number) => void;
  /** Stage index that just completed — plays a one-shot pulse. */
  recentlyCompletedStep: number | null;
  /** Human reason a locked stage can't be reached (tooltip). */
  disabledReason: (i: number) => string | undefined;
}

/**
 * StageRail — the in-flow horizontal progress + navigation for a deep-work
 * session. Shows "Step N of M · {name}" and a labeled segmented bar with
 * done / current / locked states. Ported from the Vite app (v1.0.0-vite)
 * behavior-identically. Keeps the `simple-step-ribbon` testid + one button per
 * stage (the e2e contract).
 */
export function StageRail({
  labels,
  currentStep,
  totalSteps,
  canAdvanceTo,
  onJump,
  recentlyCompletedStep,
  disabledReason,
}: StageRailProps) {
  return (
    <div className="simple-rail-wrap mb-6">
      <div className="simple-rail-head">
        <span className="simple-rail-stepnum">
          Step {Math.min(currentStep + 1, totalSteps)} of {totalSteps}
        </span>
        <span className="simple-rail-stepname">
          {labels[Math.min(currentStep, totalSteps - 1)]}
        </span>
      </div>
      <div className="simple-step-ribbon" aria-label="Lesson progress" data-testid="simple-step-ribbon">
        {labels.map((label, i) => {
          const can = canAdvanceTo(i);
          const isDone = currentStep > i;
          const isCurrent = currentStep > 0 && currentStep === i;
          const isFutureGated = !can && i > currentStep;
          return (
            <button
              key={label}
              className={cn(
                "rail-seg",
                isDone && "done",
                recentlyCompletedStep === i && "seg-completing",
                isCurrent && "current",
                isFutureGated && "locked",
              )}
              data-shortcut={String(i + 1)}
              onClick={() => {
                if (can) onJump(i);
              }}
              disabled={isFutureGated}
              aria-disabled={isFutureGated}
              aria-current={isCurrent ? "step" : undefined}
              aria-label={`${label}${isDone ? " — completed" : isCurrent ? " — current" : ""}${isFutureGated ? " (locked)" : ""}`}
              title={isFutureGated ? disabledReason(i) : label}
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
