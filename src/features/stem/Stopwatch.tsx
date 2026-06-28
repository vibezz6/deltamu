import { cn } from "@/lib/cn";

interface StopwatchProps {
  /** Elapsed seconds (count-up). */
  seconds: number;
  /** Whether the watch is currently running (drives a quiet pulse dot). */
  running?: boolean;
  /** Optional soft target in minutes — informational only, never a countdown. */
  targetMinutes?: number | null;
  className?: string;
}

function fmt(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * Stopwatch — a calm COUNT-UP readout. No countdown, no lock-in, no pressure.
 * It only shows time elapsed; if a soft target is given it's a quiet aim, never
 * a deadline. Mono + tabular so the digits don't jitter. Presentational: the
 * elapsed value is owned by the lesson (see useStopwatch) and reported on
 * completion.
 */
export function Stopwatch({ seconds, running = false, targetMinutes, className }: StopwatchProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-mono text-[11px] tabular-nums text-[var(--text-subtle)]",
        className,
      )}
      role="timer"
      aria-label={`Time studied ${fmt(seconds)}`}
      data-testid="lesson-stopwatch"
    >
      {running ? (
        <span
          aria-hidden
          className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] motion-safe:animate-pulse"
        />
      ) : null}
      <span>{fmt(seconds)}</span>
      {targetMinutes ? (
        <span className="opacity-60">· aim ~{targetMinutes}m</span>
      ) : null}
    </span>
  );
}
