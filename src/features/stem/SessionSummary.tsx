import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import type { ReactNode } from "react";
import { summarizeCalibration, calibrationMessage, type CalibrationEntry } from "@/features/stem/calibration";

export interface SessionSummaryData {
  lessonTitle: string;
  quizGrade: "strong" | "ok" | "needs-work";
  debriefText: string;
  /** The learner's session intention, called back here (optional). */
  intention?: string;
  /** Quiet planned session length (minutes), shown as planned-vs-actual (optional). */
  plannedMinutes?: number | null;
  attempts: number;
  correct: number;
  accuracy: number;
  allQuizDone: boolean;
  correctQuiz: number;
  totalQuiz: number;
  quizScorePercent: number;
  /** Missed Prove-It items with per-item calibration feedback (sure-but-wrong first). */
  missedItemsCalibrated: { n: number; question: string; yourAnswer: string; correctAnswer: string; sureWrong: boolean; feedbackText: string }[];
  commonMistakeType: { type: string; count: number };
  calibration: CalibrationEntry[];
  /** Next block preview, or null at end of track. */
  nextLesson: { title: string; hook: string } | null;
  hasJot: boolean;
  streakCurrent: number;
  timerFormatted: string;
  /** Fast-track eligibility (aced it). */
  fastTrack: boolean;
}

interface Props extends SessionSummaryData {
  simpleMode: boolean;
  onContinue: () => void;
  onStartNext: () => void;
  onBack: () => void;
  /** Optional "show your work" uploader, rendered calmly at the foot of the debrief. */
  workSlot?: ReactNode;
}

const WEAK_AREA_COPY: Record<string, string> = {
  attention: "Sign and negative errors — double-check every sign before confirming.",
  conceptual: "Conceptual gaps — re-read the idea and trace through worked examples.",
  misunderstanding: "Reading comprehension — read each question twice before answering.",
  calculation: "Calculation errors — slow down and verify each step on paper.",
};

/**
 * SessionSummary — the end-of-session recap card (the Debrief). Purely
 * presentational: derived data is computed by the parent and passed in; the only
 * side effects are the three callbacks. Ported from the Vite app (v1.0.0-vite).
 */
export function SessionSummary({
  simpleMode,
  lessonTitle,
  debriefText,
  intention,
  plannedMinutes,
  attempts,
  accuracy,
  allQuizDone,
  correctQuiz,
  totalQuiz,
  missedItemsCalibrated,
  commonMistakeType,
  calibration,
  nextLesson,
  hasJot,
  streakCurrent,
  timerFormatted,
  fastTrack,
  onContinue,
  onStartNext,
  onBack,
  workSlot,
}: Props) {
  const barColor = accuracy >= 70 ? "var(--success)" : accuracy >= 40 ? "var(--warning)" : "var(--danger)";
  const cal = summarizeCalibration(calibration);
  const calMsg = calibrationMessage(cal);
  const calWord =
    cal.verdict === "well-calibrated"
      ? "Calibrated"
      : cal.verdict === "overconfident"
        ? "Overconfident"
        : cal.verdict === "underconfident"
          ? "Underconfident"
          : cal.verdict === "mixed"
            ? "Mixed"
            : "—";

  return (
    <Card
      variant="default"
      density="roomy"
      className={cn("mt-4 mb-8 space-y-5 border-[var(--rule-strong)]", simpleMode && "simple-completion-card")}
      style={{ animation: "modal-in 350ms var(--motion-ease) both" }}
    >
      {/* ── Frame: the verdict + the intention this session set out to answer ── */}
      <div className="space-y-2 debrief-reveal">
        <div className="section-label text-[var(--accent)]">Session complete</div>
        <p className="lesson-title-serif text-[21px] leading-[1.32] tracking-[-0.01em] text-[var(--text-heading)]">
          {debriefText || lessonTitle}
        </p>
        {debriefText && (
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--text-subtle)]">{lessonTitle}</div>
        )}
        {intention && (
          <p className="lesson-title-serif italic text-[14px] leading-snug text-[var(--text-muted)] pt-0.5">You set out to: {intention}</p>
        )}
      </div>

      {/* ── Readout: the three labeled gauges. Metrics live ONLY here. ── */}
      <div className="debrief-gauges debrief-reveal" style={{ animationDelay: "60ms" }}>
        <div className="debrief-gauge">
          <span className="debrief-gauge-label">Accuracy</span>
          <span className="debrief-gauge-value">{attempts > 0 ? `${accuracy}%` : "—"}</span>
          {attempts > 0 && (
            <span className="debrief-gauge-meter" aria-hidden="true">
              <span className="debrief-gauge-fill" style={{ width: `${accuracy}%`, background: barColor }} />
            </span>
          )}
        </div>
        <div className="debrief-gauge">
          <span className="debrief-gauge-label">Calibration</span>
          <span className={cn("debrief-gauge-value debrief-gauge-word", cal.verdict === "overconfident" && "text-[var(--warning)]")}>{calWord}</span>
        </div>
        <div className="debrief-gauge">
          <span className="debrief-gauge-label">Prove It</span>
          <span className="debrief-gauge-value">{allQuizDone ? `${correctQuiz}/${totalQuiz}` : "—"}</span>
        </div>
      </div>

      {/* The calibration coaching line — quiet, beneath the gauge it summarizes. */}
      {calMsg && (
        <p
          className={cn("debrief-reveal text-[12.5px] leading-snug", cal.verdict === "overconfident" ? "text-[var(--warning)]" : "text-[var(--text-muted)]")}
          style={{ animationDelay: "90ms" }}
        >
          {calMsg}
        </p>
      )}

      <div className="text-[13.5px] leading-relaxed space-y-4 text-[var(--text)]">
        {/* ── The sealed answers resolve here — the run was sealed, so this is the reveal. ── */}
        {missedItemsCalibrated.length > 0 && (
          <div className="border-t border-[var(--rule)] pt-3 space-y-3">
            <p className="section-label text-[var(--text-muted)]">Review your misses</p>
            {missedItemsCalibrated.map((m, idx) => (
              <div key={m.n} className="space-y-0.5 debrief-miss" style={{ animationDelay: `${120 + idx * 70}ms` }}>
                <div className="font-mono text-[13.5px] text-[var(--text-heading)]">Q{m.n}: {m.question}</div>
                <div className="font-mono text-[12.5px] text-[var(--text-subtle)]">You answered: {m.yourAnswer}</div>
                <div className="font-mono text-[12.5px] text-[var(--accent)]">Correct: {m.correctAnswer}</div>
                <p className={cn("lesson-title-serif italic text-[12.5px] mt-0.5", m.sureWrong ? "text-[var(--warning)]" : "text-[var(--text-muted)]")}>{m.feedbackText}</p>
              </div>
            ))}
          </div>
        )}

        {commonMistakeType.count >= 2 && (
          <div className="border-t border-[var(--rule)] pt-3">
            <p className="text-[var(--text-muted)] text-[12px] mb-1">Focus area for next session</p>
            <p className="text-[13px]">{WEAK_AREA_COPY[commonMistakeType.type] ?? WEAK_AREA_COPY.calculation}</p>
          </div>
        )}

        {nextLesson && (
          <div className="border-t border-[var(--rule)] pt-3 space-y-2">
            <p className="text-[var(--text-muted)] text-[12px]">Next session</p>
            <p className="text-[13px] font-medium">{nextLesson.title}</p>
            {nextLesson.hook && <p className="text-[12.5px] text-[var(--text-muted)] leading-snug">{nextLesson.hook.split(/[.!?]/)[0]}.</p>}
            <Button variant="ghost" size="sm" className="mt-1" onClick={onStartNext} data-step-action>
              Start next now →
            </Button>
          </div>
        )}

        {hasJot && <p><span className="text-[var(--text-muted)]">Reflection:</span> saved to your notes.</p>}

        {fastTrack && (
          <div className="border-t border-[var(--rule)] pt-3">
            <p className="text-[12px] text-[var(--success)] font-medium mb-1">⚡ Fast track available</p>
            <p className="text-[12px] text-[var(--text-muted)] mb-2">You aced this one. Skip ahead without the intention screen.</p>
            <Button size="sm" variant="secondary" onClick={onStartNext} data-step-action>
              Skip to next block →
            </Button>
          </div>
        )}

        <div className="flex items-center gap-4 pt-2 border-t border-[var(--rule)]">
          {streakCurrent > 0 && (
            <span className="flex items-center gap-1.5 text-[13px]">
              <span className="text-[var(--text-muted)]">Day {streakCurrent}</span>
            </span>
          )}
          <span className="text-[12px] text-[var(--text-muted)] font-mono tabular-nums">
            {[timerFormatted !== "00:00" ? `${timerFormatted} studied` : "", plannedMinutes ? `planned ${plannedMinutes}m` : ""].filter(Boolean).join(" · ")}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-2 pt-1">
        <Button variant="primary" className="w-full py-3 text-[15px] font-medium" onClick={onContinue} data-step-action>Continue →</Button>
        <Button variant="ghost" className="w-full" onClick={onBack} data-step-action>Back</Button>
      </div>

      {workSlot ? <div className="border-t border-[var(--rule)] pt-4">{workSlot}</div> : null}
    </Card>
  );
}
