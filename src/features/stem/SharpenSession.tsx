import { useState, useMemo } from "react";
import { Button, Tag } from "@/components/ui";
import { buildSharpenSession } from "@/lib/sharpenSession";
import { recordSharpenResult, type StemMistake } from "@/lib/stemMistakes";

interface Props {
  onExit: () => void;
}

const TYPE_LABEL: Record<string, string> = {
  conceptual: "Concept gap",
  calculation: "Calculation slip",
  attention: "Sign / attention",
  "time-management": "Pacing",
  misunderstanding: "Misread",
};

/** Dynamic mastery copy that tracks the expanding-SRS ladder (mastery = 4 recalls). */
function streakHint(streak: number): string | null {
  switch (streak) {
    case 0:
      return "4 spaced recalls to master this.";
    case 1:
      return "3 more spaced recalls to master this.";
    case 2:
      return "2 more spaced recalls to master this.";
    case 3:
      return "One more correct and this is mastered.";
    default:
      return null;
  }
}

export function SharpenSession({ onExit }: Props) {
  // Snapshot the queue once at mount so it doesn't reshuffle mid-session.
  const queue = useMemo<StemMistake[]>(() => buildSharpenSession(5), []);
  const [idx, setIdx] = useState(0);
  const [gateOpen, setGateOpen] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [explShown, setExplShown] = useState(false);
  const [results, setResults] = useState<boolean[]>([]);

  const current = queue[idx];
  const done = idx >= queue.length;

  // ── Empty: nothing due (de-boxed prose) ──
  if (queue.length === 0) {
    return (
      <div className="space-y-3 simple-lesson" style={{ animation: "route-fade-in 350ms var(--motion-ease) both" }}>
        <p className="lesson-title-serif text-[21px] leading-snug text-[var(--text-heading)]">All caught up</p>
        <p className="font-mono text-[12.5px] text-[var(--text-muted)]">Come back tomorrow when items are due.</p>
        <button
          onClick={onExit}
          className="font-mono text-[13px] text-[var(--accent)] underline underline-offset-4 hover:opacity-80 transition-opacity"
        >
          Back
        </button>
      </div>
    );
  }

  // ── Done (de-boxed prose) ──
  if (done) {
    const correct = results.filter(Boolean).length;
    return (
      <div className="space-y-3 simple-lesson" style={{ animation: "route-fade-in 350ms var(--motion-ease) both" }}>
        <p className="lesson-title-serif text-[21px] leading-snug text-[var(--text-heading)]">Sharpen complete</p>
        <p className="font-mono text-[12.5px] text-[var(--text-muted)]">
          {correct}/{queue.length} solved · 4 spaced recalls master a weak spot
        </p>
        <button
          onClick={onExit}
          className="font-mono text-[13px] text-[var(--accent)] underline underline-offset-4 hover:opacity-80 transition-opacity"
        >
          Done
        </button>
      </div>
    );
  }

  const submit = (ok: boolean) => {
    recordSharpenResult(current.id, ok);
    setResults((r) => [...r, ok]);
    setGateOpen(false);
    setRevealed(false);
    setExplShown(false);
    setIdx((i) => i + 1);
  };

  // Self-report appears once the second beat is done (or when there's no explanation to reveal).
  const reportReady = revealed && (explShown || !current.explanation);

  return (
    <div
      className="space-y-4 simple-lesson"
      style={{ animation: "route-fade-in 350ms var(--motion-ease) both" }}
    >
      <div className="flex items-center justify-between">
        <div className="section-label">
          Sharpen · {idx + 1} of {queue.length}
        </div>
        <button
          onClick={onExit}
          className="text-[11px] px-2 py-0.5 rounded text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg-hover)] transition-colors"
        >
          End
        </button>
      </div>

      <div className="simple-step-card space-y-4">
        <div className="flex items-center gap-2">
          <Tag size="sm" tone="mono">
            {current.focus.toUpperCase()}
          </Tag>
          <span className="text-[11px] text-[var(--text-subtle)]">
            from {current.lessonTitle} · {TYPE_LABEL[current.type] ?? current.type}
          </span>
        </div>

        <div className="simple-problem-hero text-center font-mono tracking-[-0.015em] text-[var(--text-heading)]">
          {current.problem}
        </div>

        {!gateOpen && !revealed && (
          <div className="simple-gate-prompt text-center">
            <p className="text-[13px] text-[var(--text-muted)] mb-2">Work it on paper first.</p>
            <Button size="sm" variant="secondary" onClick={() => setGateOpen(true)}>
              I've worked it out →
            </Button>
          </div>
        )}

        {gateOpen && !revealed && (
          <div className="text-center">
            <Button size="sm" variant="ghost" onClick={() => setRevealed(true)}>
              Reveal solution
            </Button>
          </div>
        )}

        {revealed && (
          <div className="space-y-3 ml-1">
            {/* Solution floats — no box (matches the Guided reveal). */}
            {current.solution ? (
              <div className="font-mono text-[15px] text-[var(--text-heading)]">{current.solution}</div>
            ) : (
              <p className="text-[13.5px] leading-relaxed text-[var(--text-muted)]">
                Open-ended — check your reasoning against the lesson's worked examples.
              </p>
            )}

            {/* Two-beat: explanation revealed after the solution. */}
            {current.explanation && !explShown && (
              <Button size="sm" variant="ghost" onClick={() => setExplShown(true)}>
                Reveal explanation
              </Button>
            )}
            {current.explanation && explShown && (
              <p className="text-[13.5px] leading-relaxed text-[var(--text)]">{current.explanation}</p>
            )}

            {/* Self-report as text-links (matches the Guided Matched/Missed pattern). */}
            {reportReady && (
              <div className="flex gap-4 pt-1 text-[12px] font-mono">
                <button
                  onClick={() => submit(true)}
                  className="text-[var(--text-muted)] hover:text-[var(--success-fg)] transition-colors"
                >
                  Got it right
                </button>
                <button
                  onClick={() => submit(false)}
                  className="text-[var(--text-muted)] hover:text-[var(--warning-fg)] transition-colors"
                >
                  Still wrong
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {streakHint(current.streak) && (
        <div className="text-center text-[11px] text-[var(--text-subtle)]">{streakHint(current.streak)}</div>
      )}
    </div>
  );
}
