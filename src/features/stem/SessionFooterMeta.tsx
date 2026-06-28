import { Stopwatch } from "@/features/stem/Stopwatch";

interface Props {
  timerRunning: boolean;
  /** Elapsed seconds (count-up). */
  timeSeconds: number;
  /** Optional soft target in minutes — informational only. */
  targetMinutes?: number | null;
}

/**
 * SessionFooterMeta — the quiet footer line under an active lesson: keyboard
 * hints + the calm count-up Stopwatch. Ported from the Vite app (v1.0.0-vite).
 *
 * No live scoreboard during work (no accuracy %, no streak flame): watching a
 * grade while working pulls attention from mastery to performance; all metrics
 * surface once, in the Debrief. The stopwatch counts up only — no countdown, no
 * pressure.
 */
export function SessionFooterMeta({ timerRunning, timeSeconds, targetMinutes }: Props) {
  return (
    <div className="mt-6 pt-4 border-t border-[var(--rule)] text-[11px] text-[var(--text-subtle)] font-mono tabular-nums flex items-center gap-3">
      <span className="hidden sm:inline text-[10px] opacity-60">Space · 1–7 · Esc</span>
      <Stopwatch
        className="ml-auto"
        seconds={timeSeconds}
        running={timerRunning}
        targetMinutes={targetMinutes}
      />
    </div>
  );
}
