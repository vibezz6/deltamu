interface Props {
  timerRunning: boolean;
  timerFormatted: string;
}

/**
 * SessionFooterMeta — the quiet footer line under an active lesson: keyboard
 * hints + the running timer.
 *
 * V3 Decision 6 (no live scoreboard during work): live accuracy %, the
 * color-coded accuracy readout, and the on-a-roll flame were removed. Watching
 * a grade while working pulls attention from mastery to performance; all
 * metrics now surface once, in the Debrief.
 */
export function SessionFooterMeta({ timerRunning, timerFormatted }: Props) {
  return (
    <div className="mt-6 pt-4 border-t border-[var(--rule)] text-[11px] text-[var(--text-subtle)] font-mono tabular-nums flex items-center gap-3">
      <span className="hidden sm:inline text-[10px] opacity-60">Space · 1–7 · Esc</span>
      {timerRunning && <span className="ml-auto">{timerFormatted}</span>}
    </div>
  );
}
