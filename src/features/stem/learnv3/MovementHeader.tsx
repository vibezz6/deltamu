import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/**
 * MovementHeader — the learnv3 "bench" framing band that sits above the stage
 * body and makes the 5 felt MOVEMENTS read as distinct PHASES. Ported from the
 * Vite app (v1.0.0-vite). It shows the current movement name, a one-line intent,
 * and a MODE label, and visually separates STUDY from RETRIEVE. When the movement
 * CHANGES it plays a brief (~200ms) transition; crossing the study↔retrieve
 * boundary plays a sharper "mode-switch". All motion is suppressed under
 * prefers-reduced-motion.
 *
 * Rendered ONLY when the learnv3 flag is on (gated by the caller).
 */

type MovementMode = "study" | "retrieve";

interface Movement {
  name: string;
  intent: string;
  mode: MovementMode;
  modeLabel: string;
}

// internal step (0..6) → movement index (0..4). Matches Learnv3Spine.
const STEP_TO_MOVEMENT = [0, 0, 1, 2, 3, 4, 4] as const;

const MOVEMENTS: readonly Movement[] = [
  { name: "Meet", intent: "Meet the idea.", mode: "study", modeLabel: "Study" },
  { name: "Watch", intent: "Watch it work.", mode: "study", modeLabel: "Study" },
  { name: "Try", intent: "Try it yourself.", mode: "retrieve", modeLabel: "Retrieve" },
  { name: "Drill", intent: "Drill it in.", mode: "retrieve", modeLabel: "Retrieve" },
  { name: "Prove · Lock", intent: "Prove it, lock it in.", mode: "retrieve", modeLabel: "Consolidate" },
] as const;

interface Props {
  /** Current internal step (0..6) from useLessonMachine. */
  currentStep: number;
}

type AnimKind = "enter" | "shift" | "mode-switch";

export function MovementHeader({ currentStep }: Props) {
  const movementIdx = STEP_TO_MOVEMENT[Math.min(Math.max(currentStep, 0), 6)] ?? 0;
  const movement = MOVEMENTS[movementIdx];

  const prevIdxRef = useRef(movementIdx);
  const [anim, setAnim] = useState<{ tick: number; kind: AnimKind }>({ tick: 0, kind: "enter" });

  useEffect(() => {
    const prevIdx = prevIdxRef.current;
    if (prevIdx === movementIdx) return;
    const crossesMode = MOVEMENTS[prevIdx].mode !== movement.mode;
    prevIdxRef.current = movementIdx;
    setAnim((a) => ({ tick: a.tick + 1, kind: crossesMode ? "mode-switch" : "shift" }));
  }, [movementIdx, movement.mode]);

  return (
    <div
      className="learnv3-movement mb-5"
      data-testid="learnv3-movement-header"
      data-mode={movement.mode}
      data-movement={movement.name}
      role="status"
      aria-live="polite"
    >
      <div key={anim.tick} className={cn("learnv3-movement-card", `lv3-anim-${anim.kind}`)}>
        <span className="learnv3-movement-toprail" aria-hidden="true" />
        <div className="learnv3-movement-row">
          <div className="learnv3-movement-text">
            <span className="learnv3-movement-kicker">
              Movement {movementIdx + 1} of {MOVEMENTS.length}
            </span>
            <span className="learnv3-movement-name">{movement.name}</span>
            <span className="learnv3-movement-intent">{movement.intent}</span>
          </div>
          <span className="learnv3-mode-pill" data-mode={movement.mode}>
            <span className="learnv3-mode-dot" aria-hidden="true" />
            {movement.modeLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
