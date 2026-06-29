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
 * The rail shows the M REAL stages. The player's machine is 1-based (the first
 * active step is 1 and merges Learn + Check onto one screen), so rail node `i`
 * maps to machine step `i + 1`. Keeps the `simple-step-ribbon` testid + one
 * button per stage (the e2e contract).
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
      <div className="simple-step-ribbon" aria-label="Lesson progress" data-testid="simple-step-ribbon">
        {labels.map((label, i) => {
          const step = i + 1;
          const can = canAdvanceTo(step);
          const isDone = currentStep > step;
          const isCurrent = currentStep === step;
          const isFutureGated = !can && step > currentStep;
          return (
            <button
              key={label}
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
              aria-label={`${label}${isDone ? " — completed" : isCurrent ? " — current" : ""}${isFutureGated ? " (locked)" : ""}`}
              title={isFutureGated ? disabledReason(step) : label}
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
