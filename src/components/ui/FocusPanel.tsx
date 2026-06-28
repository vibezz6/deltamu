import { Button } from "./Button";
import { cn } from "@/lib/cn";

interface StepDef {
  index: number;
  label: string;
  status: "done" | "current" | "upcoming";
}

interface TimerState {
  time: number;
  isRunning: boolean;
  isPaused: boolean;
  isComplete: boolean;
  formattedTime: string;
}

interface FocusPanelProps {
  steps: StepDef[];
  attempts: number;
  correct: number;
  mistakes: string[];
  /** Coaching tips — generated from session patterns, not templates. */
  coachingTips: string[];
  /** Scratch-pad note (separate from reflection jot). */
  quickNote: string;
  onQuickNoteChange: (val: string) => void;
  nextActionLabel: string;
  onNextAction: () => void;
  nextEnabled: boolean;
  /** Shown below the button when disabled. */
  nextDisabledReason?: string;
  hidden?: boolean;
  /** Session timer hook. */
  timer: TimerState;
  /** Whether the training session has been deliberately started. */
  sessionStarted: boolean;
}

/**
 * Sticky coaching panel — right sidebar in desktop focus mode.
 *
 * This is a coach, not a dashboard. It should feel like a focused trainer
 * sitting next to you: tracking your progress, noticing your patterns,
 * giving you just-in-time nudges. Not data for data's sake.
 */
export function FocusPanel({
  steps,
  attempts,
  correct,
  mistakes,
  coachingTips,
  quickNote,
  onQuickNoteChange,
  nextActionLabel,
  onNextAction,
  nextEnabled,
  nextDisabledReason,
  hidden = false,
  timer,
  sessionStarted,
}: FocusPanelProps) {
  if (hidden) return null;

  const accuracy = attempts > 0 ? Math.round((correct / attempts) * 100) : null;
  const currentStepDef = steps.find((s) => s.status === "current");

  return (
    <aside
      className={cn(
        "focus-panel w-[288px] shrink-0 self-start",
        "rounded-[var(--radius-md)] border border-[var(--rule)]",
        "bg-[var(--bg-elevated)] p-4 text-[13px] leading-snug",
        "space-y-4"
      )}
    >
      {/* ── Session Timer ── */}
      {sessionStarted && (
        <div className="flex items-center justify-between">
          <span className="text-[11px] uppercase tracking-[0.5px] text-[var(--text-muted)]">
            Session Time
          </span>
          <span className="font-mono tabular-nums text-[14px] text-[var(--text)]">
            {timer.formattedTime}
          </span>
        </div>
      )}

      {/* ── Step Timeline ── */}
      <div>
        <div className="text-[11px] uppercase tracking-[0.5px] text-[var(--text-muted)] mb-2.5">
          Progress
        </div>
        <div className="space-y-1">
          {steps.map((st) => (
            <div
              key={st.index}
              className={cn(
                "flex items-center gap-2.5 py-[3px] px-1 rounded-[4px] text-[12px] transition-colors duration-200",
                st.status === "done" && "text-[var(--text-muted)]",
                st.status === "current" && "text-[var(--accent)] font-medium bg-[var(--accent-bg)]",
                st.status === "upcoming" && "text-[var(--text-subtle)]"
              )}
            >
              <span className="w-4 shrink-0 text-center text-[11px] font-mono">
                {st.status === "done" && "✓"}
                {st.status === "current" && "→"}
                {st.status === "upcoming" && "○"}
              </span>
              <span className="truncate">{st.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Accuracy (prominent) ── */}
      <div className="flex items-center justify-between py-1.5 border-t border-[var(--rule)]">
        <span className="text-[11px] uppercase tracking-[0.5px] text-[var(--text-muted)]">
          Accuracy
        </span>
        <span className={cn(
          "font-mono tabular-nums text-[15px] font-semibold",
          accuracy !== null && accuracy >= 80 ? "text-[var(--success)]" :
          accuracy !== null && accuracy < 50 ? "text-[var(--danger)]" :
          "text-[var(--text)]"
        )}>
          {accuracy !== null ? `${accuracy}%` : "—"}
        </span>
      </div>

      {/* ── Coaching — the heart of this panel ── */}
      {coachingTips.length > 0 && (
        <div className="py-1 border-t border-[var(--rule)]">
          <div className="flex items-center gap-1.5 mb-2">
            <span className="text-[11px] uppercase tracking-[0.5px] text-[var(--accent)]">Coach</span>
            {currentStepDef && (
              <span className="text-[10px] px-1.5 py-px rounded-full bg-[var(--accent-bg)] text-[var(--accent)] font-mono">
                {currentStepDef.label}
              </span>
            )}
          </div>
          <div className="space-y-2">
            {coachingTips.map((t, i) => (
              <div key={i} className="text-[12px] text-[var(--text-muted)] leading-[1.6] pl-3 border-l-2 border-[var(--accent-border)]">
                {t}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Mistakes — only when there are mistakes to watch ── */}
      {mistakes.length > 0 && (
        <div className="py-1 border-t border-[var(--rule)]">
          <span className="text-[11px] uppercase tracking-[0.5px] text-[var(--warning)] mb-1.5 block">
            Mistakes
          </span>
          <ul className="space-y-1">
            {mistakes.slice(0, 3).map((m, i) => (
              <li key={i} className="text-[11.5px] text-[var(--text-muted)] flex gap-1.5 items-start">
                <span className="text-[var(--warning)] shrink-0 mt-px">⚠</span>
                <span className="truncate">{m.slice(0, 45)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ── Quick Note — scratch pad, not the reflection ── */}
      <div className="py-1 border-t border-[var(--rule)]">
        <span className="text-[11px] uppercase tracking-[0.5px] text-[var(--text-muted)] mb-1.5 block">
          Scratch Pad
        </span>
        <textarea
          className="w-full rounded border border-[var(--rule)] bg-[var(--bg-sunken)] px-2.5 py-2 text-[12px] outline-none resize-none focus:border-[var(--accent-border)] transition-colors"
          rows={2}
          placeholder="Quick thought, key fact..."
          value={quickNote}
          onChange={(e) => onQuickNoteChange(e.target.value)}
        />
        <p className="text-[10px] text-[var(--text-subtle)] mt-1">For scratch notes. Your reflection is saved separately.</p>
      </div>

      {/* ── Next action — the primary CTA ── */}
      <div className="pt-1">
        <Button
          variant="primary"
          className="w-full text-[13px] py-2.5 font-medium"
          onClick={onNextAction}
          disabled={!nextEnabled}
        >
          {nextActionLabel}
        </Button>
        {!nextEnabled && nextDisabledReason && (
          <p className="mt-2 text-[11px] text-[var(--text-subtle)] text-center leading-[1.5] px-1">
            {nextDisabledReason}
          </p>
        )}
      </div>
    </aside>
  );
}
