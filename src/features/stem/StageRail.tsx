import { cn } from "@/lib/cn";

interface StageRailProps {
  /** Ordered stage labels (e.g. Learn · Check · Guided · …). */
  labels: string[];
  /** Current machine step (1-based; rail node i = machine step i + 1). */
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
 * done / current / locked states.
 *
 * Consistent 6 real stages (Learn step merges the quick-check). Rail node `i`
 * maps to machine step `i + 1`. Keeps the `simple-step-ribbon` testid + one
 * button per stage (the e2e contract). Batch C ribbon off-by-one resolved.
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
          Step {Math.min(currentStep, totalSteps)} of {totalSteps}
        </span>
        <span className="simple-rail-stepname">
          {labels[Math.min(currentStep - 1, totalSteps - 1)]}
        </span>
      </div>
      <div
        className="simple-step-ribbon"
        role="group"
        aria-label="Lesson progress"
        data-testid="simple-step-ribbon"
      >
        {labels.map((label, i) => {
          const step = i + 1;
          const can = canAdvanceTo(step);
          const isDone = currentStep > step;
          const isCurrent = currentStep === step;
          const isFutureGated = !can && step > currentStep;
          const reason = isFutureGated ? disabledReason(step) : undefined;
          const stateLabel = isDone
            ? "completed"
            : isCurrent
              ? "current"
              : isFutureGated
                ? `locked${reason ? `: ${reason}` : ""}`
                : "available";
          return (
            <button
              key={label}
              type="button"
              className={cn(
                "rail-seg",
                isDone && "done",
                recentlyCompletedStep === step && "seg-completing",
                isCurrent && "current",
                isFutureGated && "locked",
              )}
              data-shortcut={String(step)}
              onClick={() => {
                if (can) onJump(step);
              }}
              disabled={isFutureGated}
              aria-disabled={isFutureGated}
              aria-current={isCurrent ? "step" : undefined}
              aria-label={`Step ${step} of ${totalSteps}: ${label} — ${stateLabel}`}
              title={isFutureGated ? reason : label}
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
