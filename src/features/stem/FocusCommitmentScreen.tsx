import { useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/Button";
import { Clock } from "lucide-react";
import { getThread, threadGreeting } from "@/lib/learningThread";
import { buildSharpenSession } from "@/lib/sharpenSession";
import { SharpenSession } from "./SharpenSession";

interface FocusCommitmentScreenProps {
  focus: "math" | "cs" | "science";
  lessonCount: number;
  estimatedMinutes: number;
  todayTitle?: string;
  onStart: (intention: string, customMinutes: number) => void;
}

export function FocusCommitmentScreen({
  focus,
  lessonCount,
  estimatedMinutes,
  todayTitle,
  onStart,
}: FocusCommitmentScreenProps) {
  const [intention, setIntention] = useState("");
  const [customMinutes, setCustomMinutes] = useState(estimatedMinutes);
  const [warmingUp, setWarmingUp] = useState(false);
  const thread = getThread();
  const warmups = buildSharpenSession(2);

  // The calm full-screen desk that both the warm-up and the commitment form sit
  // on, so dropping into Sharpen and back doesn't change the backdrop.
  const workspaceClass =
    "simple-workspace fixed inset-0 z-[var(--z-modal)] flex items-center justify-center px-4";
  const workspaceStyle: CSSProperties = {
    animation: "route-fade-in 350ms var(--motion-ease) both",
    background:
      "radial-gradient(120% 80% at 50% -10%, rgba(216,161,74,0.06), transparent 55%), var(--simple-bg-page, #13110e)",
  };

  // Actionable warm-up: work the queued Sharpen items inline before committing to
  // the session (a real retrieval cue). On exit, fall back to the commitment form.
  if (warmingUp) {
    return (
      <div className={workspaceClass} style={workspaceStyle}>
        <div className="w-full max-w-[500px]">
          <SharpenSession onExit={() => setWarmingUp(false)} />
        </div>
      </div>
    );
  }

  return (
    <div className={workspaceClass} style={workspaceStyle}>
      <div className="w-full max-w-[500px] space-y-7">
        {/* Header */}
        <div className="text-center space-y-1.5">
          <div className="text-[10px] uppercase tracking-[0.14em] text-[var(--text-subtle)] font-mono">
            {focus.toUpperCase()} TRACK · SESSION
          </div>
          <h1 className="lesson-title-serif text-[26px] font-semibold tracking-[-0.01em] text-[var(--text-heading)]">
            Set your intention
          </h1>
          <div className="text-[12.5px] text-[var(--text-muted)]">
            {lessonCount} block{lessonCount > 1 ? "s" : ""} · ~{estimatedMinutes} min
          </div>
          <p className="text-[13px] text-[var(--text-muted)] max-w-[40ch] mx-auto pt-1 leading-relaxed">
            {threadGreeting(thread)}
          </p>
          {todayTitle && (
            <p className="text-[13px] text-[var(--text-muted)] max-w-[40ch] mx-auto leading-relaxed">
              Today: {todayTitle}
            </p>
          )}
          {thread?.lastTakeaway && (
            <p className="text-[12px] italic text-[var(--text-subtle)] max-w-[40ch] mx-auto leading-relaxed">
              You left off: “{thread.lastTakeaway}”
            </p>
          )}
          {thread && thread.conceptsStrengthened > 0 && (
            <div className="inline-flex items-center gap-1.5 mt-1 text-[11px] text-[var(--text-muted)]">
              <span>◆</span>
              <span>{thread.conceptsStrengthened} concepts strengthened so far</span>
            </div>
          )}
        </div>

        {warmups.length > 0 && (
          <button
            type="button"
            onClick={() => setWarmingUp(true)}
            className="w-full text-left rounded-[var(--radius)] border border-[var(--rule)] bg-[var(--bg-elevated)] px-3 py-2.5 transition-colors hover:border-[var(--rule-strong)]"
          >
            <div className="text-[11px] text-[var(--text)] uppercase tracking-[0.08em] mb-1">
              Warm up first ({warmups.length}) →
            </div>
            <p className="text-[12.5px] text-[var(--text-muted)]">
              A couple of problems you missed before are queued in Sharpen — quick retrieval to prime today's session.
            </p>
          </button>
        )}

        {/* Intention */}
        <div className="space-y-1.5">
          <div className="text-[11px] text-[var(--text-subtle)] uppercase tracking-[0.08em]">
            What do you want to nail today?
          </div>
          <input
            type="text"
            placeholder="e.g. Understand why negative × negative = positive..."
            value={intention}
            onChange={(e) => setIntention(e.target.value)}
            className="w-full rounded-[var(--radius)] border border-[var(--rule)] bg-[var(--bg-sunken)] px-3.5 py-2.5 text-[14px] outline-none focus:border-[var(--accent-border)] transition-colors"
          />
          <div className="text-[11px] text-[var(--text-subtle)]">
            Write your intention. Your brain will hold you to it.
          </div>
        </div>

        {/* Timer */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2 text-[13px] text-[var(--text-muted)]">
            <Clock size={14} />
            Session timer
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCustomMinutes(Math.max(5, customMinutes - 5))}
              className="w-8 h-8 rounded flex items-center justify-center text-[15px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] transition-colors"
              aria-label="Decrease session length"
            >
              −
            </button>
            <span className="w-10 text-center font-mono text-[16px] tabular-nums text-[var(--text-heading)]">
              {customMinutes}
            </span>
            <button
              onClick={() => setCustomMinutes(Math.min(120, customMinutes + 5))}
              className="w-8 h-8 rounded flex items-center justify-center text-[15px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] transition-colors"
              aria-label="Increase session length"
            >
              +
            </button>
            <span className="text-[12px] text-[var(--text-subtle)] ml-1">min</span>
          </div>
        </div>

        {/* Start */}
        <Button
          variant="primary"
          className="w-full py-3 text-[15px] font-medium"
          onClick={() => onStart(intention, customMinutes)}
        >
          Start {customMinutes}-min session →
        </Button>

        <p className="text-center text-[10px] text-[var(--text-subtle)] leading-relaxed">
          You can pause anytime. Progress auto-saves.
        </p>
      </div>
    </div>
  );
}
