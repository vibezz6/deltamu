"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import type { PureLesson } from "@/features/stem/sampleLessons";
import { practicePrompt, practiceSolution, practiceExplanation } from "@/features/stem/sampleLessons";
import { cn } from "@/lib/cn";
import { useMistakeTracker, type MistakeType } from "@/features/stem/useMistakeTracker";
import { ConfidencePicker } from "@/features/stem/ConfidencePicker";
import { StageRail } from "@/features/stem/StageRail";
import { Learnv3Spine } from "@/features/stem/learnv3/Learnv3Spine";
import { MovementHeader } from "@/features/stem/learnv3/MovementHeader";
import { useLearnv3 } from "@/features/stem/useLearnv3";
import { repsActionState } from "@/features/stem/repsFlow";
import { SessionHeader } from "@/features/stem/SessionHeader";
import { SessionSummary } from "@/features/stem/SessionSummary";
import { SessionFooterMeta } from "@/features/stem/SessionFooterMeta";
import { PitfallsCallout } from "@/features/stem/PitfallsCallout";
import { confidenceFeedback } from "@/features/stem/calibration";
import {
  useLessonMachine,
  STEP_LABELS,
  TOTAL_STEPS,
  type SessionStats,
  type LessonCompletion,
} from "@/features/stem/useLessonMachine";
import { nextFocusLabel } from "@/features/stem/srs";

interface Props {
  lesson: PureLesson;
  onComplete?: (stats: SessionStats, completion?: LessonCompletion) => void;
  onReflect?: (text: string) => void;
  isCompleted?: boolean;
  /** The learner's typed intention (optional). */
  intention?: string;
  /** Quiet planned session length (minutes); Debrief-only, no live timer. */
  plannedMinutes?: number | null;
  /** Optional node rendered at the foot of the Debrief (e.g. the work uploader). */
  debriefSlot?: ReactNode;
}

/**
 * PureSTEMLesson — the deep-work training session. Ported from the Vite app
 * (v1.0.0-vite). Every step demands honest engagement before you move on:
 * reveal the idea → guided practice → SEALED Prove It (commit before reveal) →
 * honest Debrief.
 *
 * Single warm "one task, one sheet" cockpit (the FocusPanel two-column layout
 * was full-mode only and is dropped here — showPanel is permanently false).
 */

type MistakeTrackerInstance = ReturnType<typeof useMistakeTracker>;

function StepDone({ label, timeSeconds, isLast }: { label: string; timeSeconds?: number; isLast?: boolean }) {
  const fmt = timeSeconds != null && timeSeconds > 0
    ? timeSeconds >= 60 ? `${Math.floor(timeSeconds / 60)}m ${timeSeconds % 60}s` : `${timeSeconds}s`
    : undefined;
  return (
    <div className={cn("step-done-row", isLast && "step-done-last")}>
      <span className="step-done-check">✓</span>
      <span>{label}</span>
      {fmt && <span className="step-done-time">{fmt}</span>}
    </div>
  );
}

function InlineCoachNote({
  simpleMode,
  currentStep,
  mistakeTracker,
}: {
  simpleMode: boolean;
  currentStep: number;
  mistakeTracker: MistakeTrackerInstance;
}) {
  const sectionId = `step-${currentStep}`;
  const stepMistakes = mistakeTracker.getMistakesForSection(sectionId);
  const stepMistakeCount = stepMistakes.length;
  if (!simpleMode || stepMistakeCount < 2) return null;

  const typeCounts: Record<string, number> = {};
  stepMistakes.forEach((m) => {
    typeCounts[m.type] = (typeCounts[m.type] || 0) + 1;
  });
  const topType = Object.entries(typeCounts).sort(([, a], [, b]) => b - a)[0];
  const commonType = topType ? { type: topType[0] as MistakeType, count: topType[1] } : { type: "calculation" as const, count: stepMistakeCount };

  const tips: Record<string, string> = {
    attention: `You've missed ${commonType.count} questions involving signs or negatives. Double-check every sign before answering.`,
    conceptual: `You've had ${commonType.count} conceptual gaps. Re-read the core idea before the next question.`,
    calculation: `You've made ${commonType.count} calculation errors. Slow down and verify each step on paper.`,
    misunderstanding: `You've misread ${commonType.count} questions. Read twice before answering.`,
    "time-management": `You've had ${commonType.count} timing issues. Don't rush — accuracy over speed.`,
  };
  const msg = tips[commonType.type] || `Watch your ${commonType.type} mistakes (${commonType.count} so far).`;
  return (
    <div className="simple-coach-note" role="status" aria-live="polite">
      <span className="text-[var(--warning)] mr-1.5">◆</span>
      {msg}
    </div>
  );
}

export function PureSTEMLesson({ lesson, onComplete, onReflect, isCompleted, intention, plannedMinutes, debriefSlot }: Props) {
  const {
    advanceTo,
    stepDurations,
    allPracticeDone,
    allQuizDone,
    anyGuidedDone,
    anyTryDone,
    attempts,
    buildStats,
    buildCompletion,
    calibration,
    canAdvanceTo,
    canFinish,
    checkPractice,
    checkQuizQuestion,
    commonMistakeType,
    conceptRead,
    conceptRevealed,
    conceptRestate,
    confirmComplete,
    correct,
    correctQuiz,
    currentStep,
    dwellTime,
    focusLessons,
    getDebriefText,
    getStepDisabledReason,
    getStepIntervention,
    guidedDwellDone,
    guidedIdx,
    guidedReveals,
    guidedResult,
    handleComplete,
    handleJotChange,
    handleQuickCheck,
    handleQuickCheckStart,
    handleQuizAnswer,
    handleTryGate,
    handleTrySelfReport,
    handleTryConfidence,
    hasJot,
    jot,
    lessonIndex,
    markGuided,
    mistakes,
    mistakeTracker,
    nextAction,
    nextPractice,
    placeholderText,
    practiceChecked,
    practiceDwellDone,
    practiceGate,
    practiceIdx,
    repsSource,
    qcConfidence,
    qcSelected,
    qcShown,
    qcThinkCountdown,
    qcThinkDone,
    quizConfidence,
    quizGrade,
    quizRevealed,
    quizScorePercent,
    quizSingle,
    quizWrongExplains,
    recentlyCompletedStep,
    saveReflection,
    saveStatus,
    sessionStarted,
    setConceptRead,
    setConceptRevealed,
    setConceptRestate,
    setCurrentStep,
    setGuidedIdx,
    setInterventionShown,
    setJot,
    setPracticeGate,
    setQcConfidence,
    setQuizConfidence,
    setQuizWrongExplains,
    setSessionStarted,
    setShowPauseDialog,
    setShowRecap,
    showPauseDialog,
    showRecap,
    simpleMode,
    stepHint,
    streakCurrent,
    timer,
    toggleGuided,
    totalQuiz,
    tryDwellDone,
    tryGates,
    tryConfidence,
    trySelfReported,
    tryThinkReady,
    understanding,
    markUnderstanding,
    visibleStep,
  } = useLessonMachine({ lesson, onComplete, onReflect, isCompleted });
  const learnv3 = useLearnv3();

  const estMinutes = Math.max(5, lesson.practice.length * 2 + lesson.quiz.length);

  // ── Render ──
  const outerWidth = simpleMode
    ? "max-w-[820px] mx-auto" // one-task focus: wider, centered "this is the one thing" column
    : "max-w-[var(--measure-prose)] mx-auto";
  // V3 Decision 7 — Prove It is SEALED for short quizzes (≤6 Q): answers lock
  // with no per-question result; feedback resolves together in the Debrief.
  const sealed = simpleMode && lesson.quiz.length <= 6;

  return (
    <div
      className={cn(outerWidth, simpleMode ? "simple-lesson" : "", learnv3 && "learnv3-active")}
      data-simple-deep-work={simpleMode ? "true" : undefined}
      style={{ animation: "route-fade-in 350ms var(--motion-ease) both" }}
    >
      {/* ── Pause Dialog ── */}
      {showPauseDialog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pause session"
          className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center bg-black/50"
          onClick={() => setShowPauseDialog(false)}
        >
          <div
            className="bg-[var(--bg-panel)] border border-[var(--rule-strong)] rounded-[var(--radius-lg)] p-6 max-w-sm w-full mx-4 shadow-[var(--shadow-overlay)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-lg font-semibold text-[var(--text-heading)] mb-2">Pause session?</div>
            <p className="text-[13px] text-[var(--text-muted)] mb-5">Your progress is kept while this lesson is open. You can resume anytime.</p>
            <div className="flex gap-2">
              <Button variant="primary" className="flex-1" onClick={() => setShowPauseDialog(false)}>Keep going</Button>
              <Button variant="ghost" className="flex-1" onClick={() => { setShowPauseDialog(false); onComplete?.(buildStats()); }}>End session</Button>
            </div>
          </div>
        </div>
      )}

      <div>
        {/* ── Single column ── */}
        <div className={cn("min-w-0 flex-1", simpleMode ? "simple-page simple-margin" : "")}>
          {/* ── Step Rail — primary in-flow orientation ── */}
          {simpleMode && sessionStarted && (
            learnv3 ? (
              <Learnv3Spine
                currentStep={currentStep}
                canAdvanceTo={canAdvanceTo}
                onJump={advanceTo}
                recentlyCompletedStep={recentlyCompletedStep}
                disabledReason={getStepDisabledReason}
              />
            ) : (
              <StageRail
                labels={STEP_LABELS}
                currentStep={currentStep}
                totalSteps={TOTAL_STEPS}
                canAdvanceTo={canAdvanceTo}
                onJump={advanceTo}
                recentlyCompletedStep={recentlyCompletedStep}
                disabledReason={getStepDisabledReason}
              />
            )
          )}

          {/* ── Movement framing band (learnv3 only) ── */}
          {learnv3 && simpleMode && sessionStarted && (
            <MovementHeader currentStep={currentStep} />
          )}

          {/* ── Intention whisper: the silent goal anchor ── */}
          {simpleMode && sessionStarted && intention && (
            <div className="font-mono text-[12px] text-[var(--text-subtle)] mb-4" role="note">
              Today: {intention}
            </div>
          )}

          {/* ── STEP 0: Title + Hook + "Begin" gate ── */}
          <SessionHeader
            focus={lesson.focus}
            title={lesson.title}
            hook={lesson.hook}
            simpleMode={simpleMode}
            sessionStarted={sessionStarted}
            currentStep={currentStep}
            repCount={lesson.practice.length}
            proveItCount={lesson.quiz.length}
            estMinutes={estMinutes}
            onPause={() => setShowPauseDialog(true)}
            onBegin={() => { setSessionStarted(true); setCurrentStep(1); }}
          />

          {/* ── STEP 1: Concept + Quick Check ── */}
          {visibleStep(1) && (
            <>
              {currentStep > 1 ? (
                <StepDone label="The idea" timeSeconds={stepDurations[1]} isLast={currentStep === 2} />
              ) : !conceptRevealed ? (
                <div className="mb-6 step-enter simple-step-card">
                  <p className="lesson-title-serif italic text-[15px] leading-relaxed text-[var(--text-muted)]">{lesson.hook}</p>
                  <div className="mt-4 pt-3 border-t border-[var(--rule)]">
                    <div className="section-label mb-2 text-[var(--accent)]">Before we start — what comes to mind when you think about {lesson.title}?</div>
                    <button
                      onClick={() => setConceptRevealed(true)}
                      data-step-action
                      className="text-[13px] text-[var(--accent)] underline underline-offset-4 hover:opacity-80 transition-opacity"
                    >
                      Reveal the idea →
                    </button>
                  </div>
                </div>
              ) : (
                <div className={cn("mb-6 step-enter", simpleMode ? "simple-step-card" : "section-concept")}>
                  <div className="section-label mb-2 flex items-center gap-2">
                    <span>The idea</span>
                  </div>
                  <p className={cn(simpleMode ? "simple-concept-text" : "text-[15px] leading-[1.75] text-[var(--text)]")}>{lesson.concept}</p>

                  {/* Active engagement: restate in your own words */}
                  {!conceptRead ? (
                    <div className="mt-4 pt-3 border-t border-[var(--rule)]">
                      <div className="text-[13px] text-[var(--text-muted)] mb-2">
                        In one sentence, what does this mean in your own words?
                      </div>
                      <textarea
                        className="w-full rounded-[var(--radius)] border border-[var(--rule)] bg-[var(--bg-sunken)] px-3 py-2 text-[13px] outline-none resize-none focus:border-[var(--accent-border)] transition-colors"
                        rows={2}
                        placeholder="Type your summary..."
                        value={conceptRestate}
                        onChange={(e) => setConceptRestate(e.target.value)}
                      />
                      <Button
                        size="sm"
                        variant="secondary"
                        className="mt-2"
                        disabled={!simpleMode && conceptRestate.trim().length < 5}
                        onClick={() => setConceptRead(true)}
                        data-step-action
                      >
                        Got it — move to Quick Check
                      </Button>
                      {simpleMode && conceptRestate.trim().length < 5 && (
                        <p className="mt-1.5 text-[11px] text-[var(--text-subtle)]">
                          Taking a moment to restate helps memory.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="mt-3 flex items-center gap-2 text-[12px] text-[var(--success)]">
                      <span>✓</span>
                      <span>Concept processed</span>
                    </div>
                  )}

                  {/* Quick Check — self-paced think-first */}
                  {conceptRead && (
                    <div className="mt-5">
                      <div className="section-label mb-2 text-[var(--accent)] flex items-center gap-2">
                        <span>Quick check</span>
                      </div>
                      <div className={cn("my-3 text-center font-mono tracking-[-0.015em] text-[var(--text-heading)]", simpleMode ? "simple-problem-hero" : "problem-display rounded-[var(--radius)] border border-[var(--rule-strong)] bg-[var(--bg-sunken)] px-4 py-4")}>
                        {lesson.quiz[0]?.q ?? "Quick check"}
                      </div>

                      {/* Options — only appear after the learner arms the reveal */}
                      {qcThinkCountdown !== null && qcThinkCountdown <= 0 && (
                        <>
                          {qcSelected === null && (
                            <ConfidencePicker value={qcConfidence} onPick={setQcConfidence} />
                          )}
                          <div className="flex flex-col gap-1 mt-3 max-w-[44ch]">
                            {(lesson.quiz[0]?.options ?? ["-9", "9", "0", "18"]).map((opt, oi) => {
                              const sel = qcSelected === oi;
                              const correctIdx = lesson.quiz[0]?.correct ?? 1;
                              const shown = qcShown;
                              const isRight = shown && oi === correctIdx;
                              const isWrongSel = shown && sel && oi !== correctIdx;
                              return (
                                <button key={oi} onClick={() => handleQuickCheck(oi)} disabled={qcShown || !qcConfidence}
                                  className={cn(
                                    "text-left font-mono text-[15px] py-1.5 pl-3 border-l-2 transition-all disabled:opacity-40",
                                    isRight ? "border-[var(--success)] text-[var(--success-fg)] font-medium"
                                      : isWrongSel ? "border-[var(--danger)] text-[var(--danger-fg)]"
                                      : sel ? "border-[var(--accent)] text-[var(--text-heading)]"
                                      : "border-transparent text-[var(--text)] hover:border-[var(--rule-strong)] hover:text-[var(--text-heading)]",
                                  )}>
                                  {opt}{isRight ? <span className="ml-2 text-[var(--success)]">✓</span> : isWrongSel ? <span className="ml-2 text-[var(--danger)]">✗</span> : null}
                                </button>
                              );
                            })}
                          </div>
                          {qcSelected === null && !qcConfidence && (
                            <p className="mt-1.5 text-[11px] text-[var(--text-subtle)]">Pick how sure you are first.</p>
                          )}
                        </>
                      )}

                      {/* Self-paced arm — reveal options when ready (no timer) */}
                      {qcThinkCountdown === null && qcSelected === null && (
                        <div className="mt-4 simple-gate-prompt">
                          <p className="text-[12.5px] text-[var(--text-muted)] mb-2">Think it through, then reveal the options.</p>
                          <Button size="sm" variant="secondary" onClick={handleQuickCheckStart} data-step-action>
                            Show answer options →
                          </Button>
                        </div>
                      )}

                      {qcShown && !qcThinkDone && (
                        <div className="mt-2 text-[12.5px] text-[var(--text-muted)] animate-pulse">
                          Let that result land — explanation in a moment...
                        </div>
                      )}
                      {qcThinkDone && (
                        <div className="mt-2 text-[12.5px] text-[var(--text-muted)]">
                          {lesson.quiz[0]?.explain ?? "Absolute value = distance from zero (always ≥ 0)."}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* ── STEP 2: Guided Problems ── */}
          {visibleStep(2) && (
            <>
              {currentStep > 2 ? (
                <StepDone label="Guided" timeSeconds={stepDurations[2]} isLast={currentStep === 3} />
              ) : (
                <div className={cn("mb-6 step-enter", simpleMode && "simple-step-card")}>
                  <InlineCoachNote key={currentStep} simpleMode={simpleMode} currentStep={currentStep} mistakeTracker={mistakeTracker} />
                  {simpleMode && (() => { const msg = getStepIntervention(currentStep); return msg ? (<div className="mb-3 px-3 py-2 rounded-[var(--radius)] bg-[var(--warning-bg)] border border-[var(--warning-border)] text-[12.5px] text-[var(--warning-fg)] flex items-start gap-2" role="alert"><span className="shrink-0 mt-0.5">⚠</span><span>Slow down — {msg}<button className="ml-2 underline text-[11px] opacity-70" onClick={() => setInterventionShown(p => ({ ...p, [currentStep]: true }))}>got it</button></span></div>) : null; })()}
                  {stepHint && currentStep === 2 && <div className="step-hint-banner">{stepHint}</div>}
                  <div className="section-label mb-3 flex items-center gap-2">
                    <span>Guided</span>
                    {lesson.workedExamples.length > 1 && (
                      <span className="ml-auto text-[10px] text-[var(--text-muted)] font-mono tabular-nums">
                        {guidedIdx + 1} of {lesson.workedExamples.length}
                      </span>
                    )}
                  </div>
                  {(() => {
                    const i = guidedIdx;
                    const ex = lesson.workedExamples[i];
                    if (!ex) return null;
                    const rev = guidedReveals[i] || { attempted: false, hint: false, solution: false };
                    const isLastGuided = i >= lesson.workedExamples.length - 1;
                    return (
                      <div key={i} className="mb-4 step-enter">
                        <div className={cn("my-2 text-center font-mono tracking-[-0.015em] text-[var(--text-heading)]", simpleMode ? "simple-problem-hero" : "problem-display rounded-[var(--radius)] border border-[var(--rule-strong)] bg-[var(--bg-sunken)] px-4 py-4")}>
                          {ex.problem}
                        </div>
                        <div className={cn("space-y-3", !simpleMode && "guided-card")}>
                          {!rev.attempted && (
                            <div className={simpleMode ? "simple-gate-prompt" : ""}>
                              <button onClick={() => toggleGuided(i, "attempted")}
                                disabled={!guidedDwellDone}
                                className={cn("text-xs px-3 py-1.5 rounded border transition-colors", simpleMode ? "border-[var(--rule-strong)] hover:border-[var(--simple-accent-border)] text-[var(--text-muted)] hover:text-[var(--text)]" : "border-[var(--rule)] hover:border-[var(--accent-border)] text-[var(--text-muted)]")}
                                data-step-action>
                                {guidedDwellDone ? "I've worked this on paper →" : `Think on paper first... (${dwellTime}s)`}
                              </button>
                            </div>
                          )}
                          {rev.attempted && (
                            <div className="ml-1 space-y-3">
                              {/* Two-beat reveal: solution, then explanation */}
                              {!rev.solution ? (
                                <Button size="sm" variant="ghost" onClick={() => toggleGuided(i, "solution")} data-step-action>
                                  Reveal solution
                                </Button>
                              ) : (
                                <div className="font-mono text-[15px] text-[var(--text-heading)]">{ex.solution}</div>
                              )}
                              {rev.solution && !rev.hint && (
                                <Button size="sm" variant="ghost" onClick={() => toggleGuided(i, "hint")} data-step-action>
                                  Reveal explanation
                                </Button>
                              )}
                              {rev.hint && (
                                <p className="text-[13.5px] leading-relaxed text-[var(--text)]">{ex.explanation}</p>
                              )}
                              {/* Comparison self-report: did your paper match? Locks after first click. */}
                              <div className="flex gap-4 pt-1 text-[12px] font-mono">
                                {guidedResult[i] === undefined ? (
                                  <>
                                    <button onClick={() => markGuided(i, true)} className="text-[var(--text-muted)] hover:text-[var(--success-fg)] transition-colors" data-step-action>Matched</button>
                                    <button onClick={() => markGuided(i, false)} className="text-[var(--text-muted)] hover:text-[var(--warning-fg)] transition-colors" data-step-action>Missed</button>
                                  </>
                                ) : (
                                  <span className="text-[var(--text-muted)]" data-self-report-locked>
                                    You marked:{" "}
                                    <span className={guidedResult[i].correct ? "text-[var(--success-fg)]" : "text-[var(--warning-fg)]"}>
                                      {guidedResult[i].correct ? "Matched" : "Missed"}
                                    </span>
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                        {/* One-at-a-time advance: appears once this problem is engaged */}
                        {rev.attempted && (
                          <div className="mt-4">
                            {!isLastGuided ? (
                              <Button
                                variant="secondary"
                                className="w-full py-2.5 text-[14px] font-medium"
                                onClick={() => setGuidedIdx((g) => g + 1)}
                                data-step-action
                              >
                                Next guided →
                              </Button>
                            ) : (
                              <Button
                                variant="primary"
                                className="continue-btn-live w-full py-2.5 text-[14px] font-medium"
                                onClick={() => advanceTo(3)}
                                data-step-action
                              >
                                Continue to You-try →
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}
            </>
          )}

          {/* ── STEP 3: You Try ── */}
          {visibleStep(3) && (
            <>
              {currentStep > 3 ? (
                <StepDone label="You try" timeSeconds={stepDurations[3]} isLast={currentStep === 4} />
              ) : (
                <div className={cn("mb-6 step-enter", simpleMode && "simple-step-card")}>
                  <InlineCoachNote key={currentStep} simpleMode={simpleMode} currentStep={currentStep} mistakeTracker={mistakeTracker} />
                  {simpleMode && (() => { const msg = getStepIntervention(currentStep); return msg ? (<div className="mb-3 px-3 py-2 rounded-[var(--radius)] bg-[var(--warning-bg)] border border-[var(--warning-border)] text-[12.5px] text-[var(--warning-fg)] flex items-start gap-2" role="alert"><span className="shrink-0 mt-0.5">⚠</span><span>Slow down — {msg}<button className="ml-2 underline text-[11px] opacity-70" onClick={() => setInterventionShown(p => ({ ...p, [currentStep]: true }))}>got it</button></span></div>) : null; })()}
                  {stepHint && currentStep === 3 && <div className="step-hint-banner">{stepHint}</div>}
                  <div className="section-label mb-3 flex items-center gap-2">
                    <span>You try</span>
                  </div>
                  <div className="space-y-5 mb-4">
                    {lesson.tryIt.map((t, i) => {
                      const gated = tryGates[i];
                      const thinkReady = tryThinkReady[i];
                      const reported = trySelfReported[i];
                      return (
                        <div key={i}>
                          <div className={cn("text-center font-mono tracking-[-0.015em] text-[var(--text-heading)]", simpleMode ? "simple-problem-hero" : "problem-display rounded-[var(--radius)] border border-[var(--rule-strong)] bg-[var(--bg-sunken)] px-5 py-5 shadow-sm")}>
                            {practicePrompt(t)}
                          </div>
                          {/* Paper-first gate */}
                          {!gated && !reported && (
                            <div className={simpleMode ? "simple-gate-prompt mt-3" : "mt-3"}>
                              <button
                                onClick={() => handleTryGate(i)}
                                disabled={!tryDwellDone}
                                className={cn("text-xs px-4 py-1.5 rounded border transition-colors", simpleMode ? "border-[var(--rule-strong)] hover:border-[var(--simple-accent-border)] text-[var(--text-muted)] hover:text-[var(--text)]" : "border-[var(--rule)] hover:border-[var(--accent-border)] text-[var(--text-muted)] hover:text-[var(--text)]")}
                                data-step-action
                              >
                                {tryDwellDone ? "I've worked this out on paper →" : `Think on paper first... (${dwellTime}s)`}
                              </button>
                            </div>
                          )}
                          {/* Confidence beat (paper-first) */}
                          {gated && !thinkReady && !reported && (
                            <div className="mt-3 p-3 rounded-[var(--radius)] border border-dashed border-[var(--accent-border)] bg-[var(--accent-bg)]">
                              <p className="text-[13px] text-[var(--text-muted)]">
                                Before checking — how sure are you about your answer?
                              </p>
                              <ConfidencePicker
                                value={tryConfidence[i] ?? null}
                                onPick={(c) => handleTryConfidence(i, c)}
                              />
                            </div>
                          )}
                          {/* Self-report after think-ready */}
                          {thinkReady && !reported && (
                            <div className="mt-3 flex gap-2">
                              <Button size="sm" variant="primary" onClick={() => handleTrySelfReport(i, true)} data-step-action>Got it</Button>
                              <Button size="sm" variant="ghost" onClick={() => handleTrySelfReport(i, false)} data-step-action>Review</Button>
                            </div>
                          )}
                          {reported && (
                            <div className="mt-3 text-[12px] font-mono text-[var(--text-muted)]" data-self-report-locked>
                              You marked:{" "}
                              <span className={reported.correct ? "text-[var(--success-fg)]" : "text-[var(--warning-fg)]"}>
                                {reported.correct ? "Got it" : "Review"}
                              </span>
                            </div>
                          )}
                          {/* Auto-show the REAL worked solution after self-report */}
                          {reported && practiceSolution(t) && (
                            <div className="mt-3 p-3 rounded-[var(--radius)] bg-[var(--bg-sunken)] border border-[var(--rule)]">
                              <div className="text-[11px] text-[var(--text-muted)] uppercase tracking-[0.5px] mb-1">Reference Solution</div>
                              <div className="font-mono text-sm leading-relaxed">{practiceSolution(t)}</div>
                              {practiceExplanation(t) && (
                                <p className="text-[12.5px] text-[var(--text)] mt-1">{practiceExplanation(t)}</p>
                              )}
                            </div>
                          )}
                          {/* No canonical solution available — honest fallback */}
                          {reported && !practiceSolution(t) && (
                            <div className="mt-3 p-3 rounded-[var(--radius)] bg-[var(--bg-sunken)] border border-dashed border-[var(--rule-strong)]">
                              <div className="text-[11px] text-[var(--text-muted)] uppercase tracking-[0.5px] mb-1">Check Yourself</div>
                              <p className="text-[12.5px] text-[var(--text-muted)]">
                                This one is open-ended — compare your reasoning to the worked examples above. If your method matches, you&apos;re on track.
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] italic pt-2 border-t border-[var(--rule)]">Self-report honestly. Understanding {">"} speed.</div>
                </div>
              )}
            </>
          )}

          {/* ── STEP 4: Practice (one at a time, self-report only) ── */}
          {visibleStep(4) && (
            <>
              {currentStep > 4 ? (
                <StepDone label="Reps" timeSeconds={stepDurations[4]} isLast={currentStep === 5} />
              ) : (
                <div className={cn("mb-6 step-enter", simpleMode && "simple-step-card")}>
                  <InlineCoachNote key={currentStep} simpleMode={simpleMode} currentStep={currentStep} mistakeTracker={mistakeTracker} />
                  {simpleMode && (() => { const msg = getStepIntervention(currentStep); return msg ? (<div className="mb-3 px-3 py-2 rounded-[var(--radius)] bg-[var(--warning-bg)] border border-[var(--warning-border)] text-[12.5px] text-[var(--warning-fg)] flex items-start gap-2" role="alert"><span className="shrink-0 mt-0.5">⚠</span><span>Slow down — {msg}<button className="ml-2 underline text-[11px] opacity-70" onClick={() => setInterventionShown(p => ({ ...p, [currentStep]: true }))}>got it</button></span></div>) : null; })()}
                  {stepHint && currentStep === 4 && <div className="step-hint-banner">{stepHint}</div>}
                  {/* Mistake-memory Reps: drill the session's misses; if none, nothing to repair. */}
                  {repsSource.length === 0 && (
                    <div className={cn("mb-4", simpleMode ? "simple-gate-prompt" : "")}>
                      <p className="text-[14px] text-[var(--text)] mb-1">No mistakes to sharpen — you nailed the lead-up.</p>
                      <p className="text-[12.5px] text-[var(--text-muted)] mb-3">Reps repair what you missed, and you missed nothing. Take a breath.</p>
                      <Button variant="primary" className="continue-btn-live" onClick={() => advanceTo(5)} data-step-action>Continue to Prove It →</Button>
                    </div>
                  )}
                  {/* Paper-first gate */}
                  {!practiceGate && repsSource.length > 0 && (
                    <div className={cn("mb-4 text-center", simpleMode ? "simple-gate-prompt" : "p-4 rounded-[var(--radius)] border border-[var(--rule-strong)] bg-[var(--bg-sunken)]")}>
                      <p className="text-sm text-[var(--text-muted)] mb-1">Work through these on paper first.</p>
                      <p className="text-[12px] text-[var(--text-subtle)] mb-3">
                        {repsSource.length} {repsSource.length === 1 ? "rep" : "reps"} — your misses first, then a couple for fluency. Work each on paper.
                      </p>
                      <Button size="sm" variant={practiceDwellDone ? "primary" : "secondary"} disabled={!practiceDwellDone} onClick={() => setPracticeGate(true)} data-step-action>
                        {practiceDwellDone ? "I've tried them — start practice" : `Think on paper first... (${dwellTime}s)`}
                      </Button>
                    </div>
                  )}
                  {practiceGate && repsSource.length > 0 && (
                    <div>
                      <div className={cn("my-3 text-center font-mono text-[var(--text-heading)]", simpleMode ? "simple-problem-hero" : "problem-display rounded-[var(--radius)] border border-[var(--rule-strong)] bg-[var(--bg-sunken)] px-4 py-4")}>
                        {practicePrompt(repsSource[practiceIdx]) || "All done!"}
                      </div>
                      <div className={cn(simpleMode ? "simple-subcard" : "")}>
                        <div className="flex items-center justify-between mb-2">
                          <div className="section-label flex items-center gap-2">
                            <span>Reps · {practiceIdx + 1} of {repsSource.length}</span>
                          </div>
                          {Object.keys(practiceChecked).length > 0 && (
                            <span className="text-[10px] text-[var(--text-muted)] tabular-nums">
                              {Object.values(practiceChecked).filter((v) => v.correct).length}/{Object.keys(practiceChecked).length} correct
                            </span>
                          )}
                        </div>

                        {/* Self-report buttons — lock to one verdict per rep */}
                        {practiceChecked[practiceIdx] === undefined ? (
                          <div className="flex gap-2 mt-3">
                            <Button size="sm" variant="primary" onClick={() => checkPractice(true)} data-step-action>Got it</Button>
                            <Button size="sm" variant="ghost" onClick={() => checkPractice(false)} data-step-action>Review</Button>
                          </div>
                        ) : (
                          <div className="mt-3 text-[12px] font-mono text-[var(--text-muted)]" data-self-report-locked>
                            You marked:{" "}
                            <span className={practiceChecked[practiceIdx].correct ? "text-[var(--success-fg)]" : "text-[var(--warning-fg)]"}>
                              {practiceChecked[practiceIdx].correct ? "Got it" : "Review"}
                            </span>
                          </div>
                        )}

                        {/* Auto-show the REAL worked solution after self-report */}
                        {practiceChecked[practiceIdx]?.solutionShown && practiceSolution(repsSource[practiceIdx]) && (
                          <div className="mt-3 p-3 rounded-[var(--radius)] bg-[var(--bg-sunken)] border border-[var(--rule)]">
                            <div className="text-[11px] text-[var(--text-muted)] uppercase tracking-[0.5px] mb-1">Solution</div>
                            <div className="font-mono text-sm leading-relaxed">
                              {practiceSolution(repsSource[practiceIdx])}
                            </div>
                            {practiceExplanation(repsSource[practiceIdx]) && (
                              <p className="text-[12.5px] text-[var(--text)] mt-1">
                                {practiceExplanation(repsSource[practiceIdx])}
                              </p>
                            )}
                          </div>
                        )}
                        {practiceChecked[practiceIdx]?.solutionShown && !practiceSolution(repsSource[practiceIdx]) && (
                          <div className="mt-3 p-3 rounded-[var(--radius)] bg-[var(--bg-sunken)] border border-dashed border-[var(--rule-strong)]">
                            <div className="text-[11px] text-[var(--text-muted)] uppercase tracking-[0.5px] mb-1">Check Yourself</div>
                            <p className="text-[12.5px] text-[var(--text-muted)]">
                              Open-ended — revisit the worked examples above and confirm your reasoning holds.
                            </p>
                          </div>
                        )}

                        {(() => {
                          const cta = repsActionState({
                            index: practiceIdx,
                            total: repsSource.length,
                            currentGraded: !!practiceChecked[practiceIdx],
                            gradedCount: Object.keys(practiceChecked).length,
                          });
                          return (
                            <div className="mt-4 space-y-1.5">
                              <Button
                                className={cn("w-full py-2.5 text-[14px] font-medium", cta.kind === "continue" && cta.enabled && "continue-btn-live")}
                                variant={cta.kind === "continue" ? "primary" : "secondary"}
                                disabled={!cta.enabled}
                                onClick={() => { if (cta.kind === "continue") advanceTo(5); else nextPractice(); }}
                                data-step-action
                              >
                                {cta.label}
                              </Button>
                              {!cta.enabled && cta.reason && (
                                <p className="text-center text-[11px] text-[var(--text-subtle)]">{cta.reason}</p>
                              )}
                              {cta.enabled && cta.kind !== "continue" && (
                                <p className="text-center text-[11px] text-[var(--text-subtle)] font-mono tabular-nums">
                                  Rep {practiceIdx + 1} of {repsSource.length}
                                </p>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* ── STEP 5: Prove It (sealed for short quizzes) ── */}
          {visibleStep(5) && (
            <>
              {currentStep > 5 ? (
                <StepDone label="Prove it" timeSeconds={stepDurations[5]} isLast={currentStep === 6} />
              ) : (
                <div className={cn("mb-6 step-enter", simpleMode && "simple-step-card")}>
                  <InlineCoachNote key={currentStep} simpleMode={simpleMode} currentStep={currentStep} mistakeTracker={mistakeTracker} />
                  {simpleMode && (() => { const msg = getStepIntervention(currentStep); return msg ? (<div className="mb-3 px-3 py-2 rounded-[var(--radius)] bg-[var(--warning-bg)] border border-[var(--warning-border)] text-[12.5px] text-[var(--warning-fg)] flex items-start gap-2" role="alert"><span className="shrink-0 mt-0.5">⚠</span><span>Slow down — {msg}<button className="ml-2 underline text-[11px] opacity-70" onClick={() => setInterventionShown(p => ({ ...p, [currentStep]: true }))}>got it</button></span></div>) : null; })()}
                  {stepHint && currentStep === 5 && <div className="step-hint-banner">{stepHint}</div>}
                  <div className={cn(simpleMode ? "simple-subcard" : "checkpoint")}>
                    <div className="section-label mb-1 flex items-center gap-2">
                      <span className="text-[var(--accent)]">Prove it</span>
                    </div>
                    <div className="text-sm mb-3 text-[var(--text-muted)]">
                      {sealed ? "Answer all — your results are revealed together at the end." : "Answer each and get immediate feedback."}
                    </div>
                    {lesson.quiz.map((q, qi) => {
                      const answered = quizSingle[qi] !== undefined;
                      const revealed = quizRevealed[qi];
                      const isCorrect = revealed && quizSingle[qi] === q.correct;
                      const showResult = revealed && !sealed;
                      return (
                        <div key={qi} className={`mb-5 pb-5 ${qi < lesson.quiz.length - 1 ? "border-b border-[var(--rule)]" : ""}`}>
                          <div className={cn("font-medium mb-2 leading-snug", simpleMode ? "text-[15px]" : "text-sm")}>{qi + 1}. {q.q}</div>
                          <div className={cn("space-y-1", simpleMode && "quiz-options")}>
                            {q.options.map((opt, oi) => {
                              const sel = quizSingle[qi] === oi;
                              return (
                                <label key={oi}
                                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-[var(--radius)] text-sm cursor-pointer transition-all ${showResult && oi === q.correct ? "bg-[var(--success-bg)] border border-[var(--success-border)]" : showResult && sel && !isCorrect ? "bg-[var(--danger-bg)] border border-[var(--danger-border)]" : revealed && sel ? "border border-[var(--accent-border)] bg-[var(--bg-hover)]" : "hover:bg-[var(--bg-hover)] border border-transparent"}`}>
                                  <input type="radio" name={`cpq${qi}`} className="accent-[var(--accent)] shrink-0 mt-0.5"
                                    checked={sel} onChange={() => handleQuizAnswer(qi, oi)} disabled={revealed} />
                                  <span className={`flex-1 ${showResult && oi === q.correct ? "font-medium text-[var(--success-fg)]" : ""}`}>{opt}</span>
                                  {showResult && oi === q.correct && <span className="text-[var(--success)] shrink-0">✓</span>}
                                  {showResult && sel && !isCorrect && <span className="text-[var(--danger)] shrink-0">✗</span>}
                                </label>
                              );
                            })}
                          </div>
                          {answered && !revealed && (
                            <div className="mt-2">
                              <ConfidencePicker
                                value={quizConfidence[qi] ?? null}
                                onPick={(c) => setQuizConfidence((prev) => ({ ...prev, [qi]: c }))}
                              />
                              <Button
                                size="sm"
                                variant="secondary"
                                className="mt-2"
                                disabled={!quizConfidence[qi]}
                                onClick={() => checkQuizQuestion(qi)}
                                data-step-action
                              >
                                {sealed ? "Lock answer" : "Check"}
                              </Button>
                            </div>
                          )}
                          {revealed && sealed && (
                            <div className="mt-2 ml-1 text-[12px] text-[var(--text-muted)] flex items-center gap-1.5" data-sealed-answered>
                              <span className="text-[var(--text-subtle)]">●</span>
                              Answer locked — revealed in your debrief
                            </div>
                          )}
                          {showResult && (
                            <div>
                              {quizConfidence[qi] && (() => {
                                const fb = confidenceFeedback(quizConfidence[qi], isCorrect);
                                const toneClass = fb.tone === "good"
                                  ? "text-[var(--success-fg)] border-[var(--success-border)] bg-[var(--success-bg)]"
                                  : fb.tone === "bad"
                                    ? "text-[var(--danger-fg)] border-[var(--danger-border)] bg-[var(--danger-bg)]"
                                    : "text-[var(--warning-fg)] border-[var(--warning-border)] bg-[var(--warning-bg)]";
                                return (
                                  <div role="status" aria-live="polite" className={cn("mt-2 mb-1 ml-1 text-[12px] leading-snug px-2.5 py-1.5 rounded-[var(--radius-sm)] border", toneClass)}>
                                    {fb.text}
                                  </div>
                                );
                              })()}
                              <div className={`mt-2 text-[12.5px] leading-snug pl-1 ${isCorrect ? "text-[var(--success-fg)]" : "text-[var(--warning-fg)]"}`}>
                                {q.explain}
                              </div>
                              {!isCorrect && (
                                <div className="mt-2 pl-1">
                                  <textarea
                                    className="w-full rounded border border-[var(--danger-border)] bg-[var(--bg-sunken)] px-2 py-1.5 text-[12px] outline-none resize-none focus:border-[var(--accent-border)] transition-colors"
                                    rows={2}
                                    placeholder="Why was your answer wrong? What should you watch for next time?"
                                    value={quizWrongExplains[qi] || ""}
                                    onChange={(e) => setQuizWrongExplains((prev) => ({ ...prev, [qi]: e.target.value }))}
                                    onBlur={(e) => {
                                      const v = e.target.value.trim();
                                      if (v && !jot.includes(`Quiz Q${qi + 1} mistake:`)) {
                                        setJot((prev) => (prev ? prev + "\n\n" : "") + `Quiz Q${qi + 1} mistake: ${v}`);
                                      }
                                    }}
                                  />
                                  {quizWrongExplains[qi]?.trim() && (
                                    <div className="mt-1 text-[11px] text-[var(--text-muted)]">✓ Weak spot noted in your reflection</div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {allQuizDone && (
                      <div className="mt-4 space-y-3">
                        {sealed ? (
                          <div className="p-3 rounded-[var(--radius)] text-sm leading-snug border border-[var(--rule)] bg-[var(--bg-sunken)]">
                            <div className="font-medium text-[var(--text)]">All {totalQuiz} answered.</div>
                            <div className="text-[12.5px] mt-1 text-[var(--text-muted)]">Your results — what you nailed and what to watch — are in the debrief, next.</div>
                          </div>
                        ) : (
                          <div className={`p-3 rounded-[var(--radius)] text-sm leading-snug transition-all duration-300 ${quizGrade === "strong" ? "bg-[var(--success-bg)] border border-[var(--success-border)]" : quizGrade === "ok" ? "bg-[var(--warning-bg)] border border-[var(--warning-border)]" : "bg-[var(--danger-bg)] border border-[var(--danger-border)]"}`}>
                            <div className="font-medium">{correctQuiz}/{totalQuiz} · {quizScorePercent}%</div>
                            <div className="text-[12.5px] mt-1 opacity-80">
                              {quizGrade === "strong" ? "Strong grasp. Good work." : quizGrade === "ok" ? "Getting there. Review what you missed." : "Revisit the concepts above and retry."}
                            </div>
                          </div>
                        )}
                        <Button
                          variant="primary"
                          className="w-full py-2.5 text-[14px] font-medium"
                          onClick={() => advanceTo(6)}
                          data-step-action
                        >
                          Continue to Lock it in →
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* ── STEP 6: Pitfalls + Reflect ── */}
          {visibleStep(6) && (
            <>
              {currentStep > 6 ? (
                <StepDone label="Lock in" timeSeconds={stepDurations[6]} isLast={currentStep === 7} />
              ) : (
                <div className={cn("mb-6 step-enter", simpleMode && "simple-step-card")}>
                  {stepHint && currentStep === 6 && <div className="step-hint-banner">{stepHint}</div>}
                  <PitfallsCallout
                    pitfalls={lesson.pitfalls}
                    mistakes={mistakes}
                    commonMistakeType={commonMistakeType}
                    simpleMode={simpleMode}
                  />

                  {/* ── Understood / Still-shaky per missed concept + one calm
                      "what to work on next" line. Sets the SRS schedule for the
                      problem-mapped misses; the line never nags. ── */}
                  {(() => {
                    const missed = lesson.quiz
                      .map((q, i) => ({ q, i }))
                      .filter(({ i }) => quizRevealed[i] && quizSingle[i] !== lesson.quiz[i]?.correct);
                    const focusLine = nextFocusLabel({
                      dueCount: missed.length,
                      dominantMistake: commonMistakeType.count > 0 ? commonMistakeType.type : null,
                      topic: missed.length > 0 ? lesson.title : null,
                    });
                    if (missed.length === 0 && !focusLine) return null;
                    return (
                      <div className={cn("mb-5", simpleMode ? "simple-subcard" : "")}>
                        {missed.length > 0 && (
                          <>
                            <div className="section-label mb-2">Before you go — how did these land?</div>
                            <div className="space-y-2.5">
                              {missed.map(({ q, i }) => {
                                const verdict = understanding[i];
                                return (
                                  <div key={i} className="flex items-center justify-between gap-3">
                                    <span className="min-w-0 flex-1 truncate text-[13px] text-[var(--text)]">{q.q}</span>
                                    {verdict === undefined ? (
                                      <span className="flex shrink-0 gap-3 font-mono text-[12px]">
                                        <button onClick={() => markUnderstanding(i, true)} className="text-[var(--text-muted)] hover:text-[var(--success-fg)] transition-colors" data-step-action data-understanding-action>Got it now</button>
                                        <button onClick={() => markUnderstanding(i, false)} className="text-[var(--text-muted)] hover:text-[var(--warning-fg)] transition-colors" data-step-action data-understanding-action>Still shaky</button>
                                      </span>
                                    ) : (
                                      <span className="shrink-0 font-mono text-[12px]" data-understanding-locked>
                                        <span className={verdict === "understood" ? "text-[var(--success-fg)]" : "text-[var(--warning-fg)]"}>
                                          {verdict === "understood" ? "Got it now" : "Still shaky"}
                                        </span>
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                            <p className="mt-2 text-[11px] text-[var(--text-subtle)]">Sets when each comes back for a second look.</p>
                          </>
                        )}
                        {focusLine && (
                          <p
                            className={cn(
                              "text-[12.5px] text-[var(--text-muted)]",
                              missed.length > 0 && "mt-3 pt-3 border-t border-[var(--rule)]",
                            )}
                            role="note"
                          >
                            {focusLine}
                          </p>
                        )}
                      </div>
                    );
                  })()}

                  <div className="section-reflection">
                    <div className="flex items-center justify-between mb-2">
                      <div className="section-label">Lock it in{mistakes.length > 0 && <span className="text-[var(--warning)]"> — focus on your weak spots above</span>}</div>
                      <div className="flex items-center gap-2">
                        {saveStatus === "saved" && <span className="text-[10px] text-[var(--success)] transition-opacity">saved</span>}
                      </div>
                    </div>
                    {/* Smart reflection prompt chips (application/transfer, not summary) */}
                    {(() => {
                      const wrongQuizIndices = lesson.quiz.map((_, i) => i).filter((i) => quizRevealed[i] && quizSingle[i] !== lesson.quiz[i]?.correct);
                      const chips: string[] = [];
                      if (wrongQuizIndices.length > 0) chips.push(`What went wrong on Q${wrongQuizIndices[0] + 1} — and how do you avoid it next time?`);
                      chips.push("Where does this show up in the real world?");
                      chips.push("Invent a case where this would break or surprise you.");
                      return (
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {chips.map((chip) => (
                            <button
                              key={chip}
                              onClick={() => setJot((prev) => (prev ? prev + "\n" + chip : chip))}
                              className="text-[11px] px-2.5 py-1 rounded-full border border-[var(--rule-strong)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--accent-border)] transition-colors bg-[var(--bg-sunken)]"
                            >
                              {chip}
                            </button>
                          ))}
                        </div>
                      );
                    })()}
                    <div className="rounded-[var(--radius-md)] border border-[var(--rule)] overflow-hidden focus-within:border-[var(--accent-border)] transition-colors">
                      <textarea className="simple-jot-area w-full border-0 outline-none resize-y bg-[var(--bg-elevated)]"
                        placeholder={mistakes.length > 0 ? `Weak spot to fix: ${mistakes[0]}. ${placeholderText}` : placeholderText}
                        value={jot} onChange={(e) => handleJotChange(e.target.value)} onBlur={saveReflection} />
                    </div>
                    {/* Word count encourager */}
                    {(() => {
                      const wordCount = jot.trim() ? jot.trim().split(/\s+/).filter(Boolean).length : 0;
                      if (wordCount <= 10) return <div className="mt-1 text-[11px] text-[var(--text-subtle)] opacity-40">...</div>;
                      if (wordCount <= 30) return <div className="mt-1 text-[11px] text-[var(--text-muted)]">Good start</div>;
                      if (wordCount <= 60) return <div className="mt-1 text-[11px] text-[var(--text-muted)]">Solid reflection</div>;
                      return <div className="mt-1 text-[11px] text-[var(--success)]">✓ Deep reflection</div>;
                    })()}
                    <div className="flex items-center gap-3 mt-2">
                      <Button size="sm" onClick={saveReflection} disabled={!simpleMode && (!jot.trim() || saveStatus === "saving")} data-step-action>
                        {saveStatus === "saving" ? "Saving..." : "Save"}
                      </Button>
                      {saveStatus === "saved" && jot.trim() && <span className="text-[11px] text-[var(--text-muted)]">Saved for your debrief</span>}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ── Bottom action — contextually aware ── */}
          {!showRecap ? (
            <div className="pt-4 pb-8 space-y-3">
              {canFinish ? (
                <Button onClick={handleComplete} variant="primary" className="w-full py-2.5 text-[15px]" data-step-action>
                  Complete & Review
                </Button>
              ) : sessionStarted && currentStep > 0 && currentStep !== 2 && currentStep !== 4 && nextAction.enabled && currentStep < TOTAL_STEPS - 1 ? (
                <Button
                  key={`continue-${currentStep}`}
                  onClick={() => nextAction.action()}
                  variant="primary"
                  className="continue-btn-live w-full py-2.5 text-[14px] flex items-center justify-between"
                  data-step-action
                >
                  <span>Continue to {STEP_LABELS[currentStep + 1]} <span className="btn-arrow">→</span></span>
                  <span className="btn-shortcut">Space</span>
                </Button>
              ) : currentStep === 2 || currentStep === 4 ? null : (
                <div className="text-center text-[12px] text-[var(--text-subtle)] leading-relaxed border border-dashed border-[var(--rule)] rounded-[var(--radius)] py-3 px-4">
                  {(() => {
                    if (!sessionStarted) return "Press Space to start the session";
                    if (currentStep === 0) return "Press Space to start the session";
                    if (currentStep === 1 && !conceptRead) return "Read the idea and write a one-line summary above";
                    if (currentStep === 1 && conceptRead && !(qcShown && qcThinkDone)) return "Answer the quick check — first think, then select";
                    if (currentStep === 1 && conceptRead && qcShown && qcThinkDone) return "Press Space to continue to Guided";
                    if (currentStep === 2 && !anyGuidedDone) return "Work through at least one guided problem above (paper first, then self-report)";
                    if (currentStep === 3 && !anyTryDone) return "Try at least one You-try problem above (paper first)";
                    if (currentStep === 4 && !allPracticeDone) return `Complete all ${lesson.practice.length} reps above`;
                    if (currentStep === 5 && !allQuizDone) return "Answer and check all Prove It questions above";
                    if (currentStep === 5 && allQuizDone && !jot.trim()) return "Write a reflection below to finish the session";
                    if (currentStep === 6 && !jot.trim()) return "Write a reflection below";
                    return "Keep going — you're making progress";
                  })()}
                </div>
              )}
            </div>
          ) : (
            <SessionSummary
              simpleMode={simpleMode}
              lessonTitle={lesson.title}
              quizGrade={quizGrade}
              intention={intention}
              plannedMinutes={plannedMinutes}
              debriefText={getDebriefText()}
              attempts={attempts}
              correct={correct}
              accuracy={attempts > 0 ? Math.round((correct / attempts) * 100) : 0}
              allQuizDone={allQuizDone}
              correctQuiz={correctQuiz}
              totalQuiz={totalQuiz}
              quizScorePercent={quizScorePercent}
              missedItemsCalibrated={lesson.quiz
                .map((q, i) => ({ q, i }))
                .filter(({ q, i }) => quizRevealed[i] && quizSingle[i] !== q.correct)
                .map(({ q, i }) => ({
                  n: i + 1,
                  question: q.q,
                  yourAnswer: q.options[quizSingle[i]] ?? "—",
                  correctAnswer: q.options[q.correct] ?? "—",
                  sureWrong: quizConfidence[i] === "sure",
                  feedbackText: confidenceFeedback(quizConfidence[i] ?? "think", false).text,
                }))
                .sort((a, b) => Number(b.sureWrong) - Number(a.sureWrong))}
              commonMistakeType={commonMistakeType}
              calibration={calibration}
              nextLesson={(() => {
                const nextIdx = lessonIndex >= 0 ? lessonIndex + 1 : -1;
                const nextL = nextIdx >= 0 && nextIdx < focusLessons.length ? focusLessons[nextIdx] : null;
                return nextL ? { title: nextL.title, hook: nextL.hook } : null;
              })()}
              hasJot={hasJot}
              streakCurrent={streakCurrent}
              timerFormatted={timer.formattedTime}
              fastTrack={quizScorePercent === 100 && attempts > 0 && Math.round((correct / attempts) * 100) >= 90 && attempts <= totalQuiz + 2}
              onContinue={confirmComplete}
              onStartNext={() => { saveReflection(); onComplete?.(buildStats(), buildCompletion()); }}
              onBack={() => setShowRecap(false)}
              workSlot={debriefSlot}
            />
          )}

          {/* Footer meta — calm count-up Stopwatch (no live scoreboard) */}
          {simpleMode && currentStep > 0 && !showRecap && (
            <SessionFooterMeta
              timerRunning={timer.isRunning}
              timeSeconds={timer.time}
              targetMinutes={estMinutes}
            />
          )}
        </div>
      </div>
    </div>
  );
}
