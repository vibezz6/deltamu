import { useState, useEffect, useRef, useCallback } from "react";
import type { PureLesson, PracticeItem } from "@/features/stem/sampleLessons";
import { practicePrompt, getLessonsForFocus } from "@/features/stem/sampleLessons";
import { dedupeMiss, isLocked } from "@/features/stem/selfReport";
import { useLearnv3 } from "@/features/stem/useLearnv3";
import { useStopwatch } from "@/features/stem/useStopwatch";
import { useMistakeTracker, type MistakeType } from "@/features/stem/useMistakeTracker";
import { useLessonKeyboard } from "@/features/stem/useLessonKeyboard";
import {
  canAdvanceTo as canAdvanceToGate,
  getStepDisabledReason as getStepDisabledReasonGate,
  type GateState,
} from "@/features/stem/lessonGates";
import { dwellMs } from "@/features/stem/dwell";
import type { Confidence, CalibrationEntry } from "@/features/stem/calibration";

export interface SessionStats {
  quizScore: number;
  quizTotal: number;
  accuracy: number;
  timeSeconds: number;
  topMistakeType: string | null;
}

/** Per Prove-It answer, surfaced to the persistence layer (lesson_attempts). */
export interface ProveItAttempt {
  proveItIndex: number;
  isCorrect: boolean;
  selected: number | null;
  confidence: Confidence | null;
  mistakeType: MistakeType | null;
  /**
   * The learner's Lock-in verdict for a MISSED concept ("Got it now" / "Still
   * shaky"). Drives SRS scheduling: true → advance the ladder, false → reset to
   * due-tomorrow. null when the answer was correct (no review needed). Defaults
   * to false (still-shaky) when a miss is left unanswered — the safe nudge.
   */
  understood: boolean | null;
}

/** Everything the persistence layer needs to write a completed lesson. */
export interface LessonCompletion {
  timeSpentSeconds: number;
  scorePercent: number;
  attempts: ProveItAttempt[];
}

export const STEP_LABELS = [
  "Learn",
  "Check",
  "Guided",
  "You-try",
  "Reps",
  "Prove it",
  "Lock in",
];

export type Step = number;
export const TOTAL_STEPS = 7;

// ── learnv3 (flagged) keyboard mapping ──
// In the learnv3 5-movement model the rail (Learnv3Spine) shows 5 MOVEMENTS with
// digits 1–5. This maps a pressed movement digit (1..5) to that movement's FIRST
// internal step, mirroring Learnv3Spine's MOVEMENT_TO_FIRST_STEP. Only consulted
// when the flag is ON; flag-OFF keeps the 1–7 → internal-step mapping.
const MOVEMENT_TO_FIRST_STEP = [0, 2, 3, 4, 5] as const;
const TOTAL_MOVEMENTS = MOVEMENT_TO_FIRST_STEP.length;

export interface UseLessonMachineArgs {
  lesson: PureLesson;
  onComplete?: (stats: SessionStats, completion?: LessonCompletion) => void;
  onReflect?: (text: string) => void;
  isCompleted?: boolean;
}

/**
 * useLessonMachine — the single owner of the deep-work session state, gate
 * transitions, and the derived next-action. Ported from the Vite app
 * (v1.0.0-vite) behavior-identically; the only adaptation is that in-progress
 * session state is EPHEMERAL (no persisted zustand/localStorage stores), and on
 * completion it emits a {@link LessonCompletion} payload for the plug-in-ready
 * Supabase persistence layer instead of writing to local stores.
 */
export function useLessonMachine({ lesson, onComplete, onReflect, isCompleted }: UseLessonMachineArgs) {
  // learnv3 (flagged, off by default): when ON, the number-key shortcuts target
  // the 5 MOVEMENTS the spine shows rather than the 7 internal steps.
  const learnv3 = useLearnv3();

  // Warm the whole "desk" while a session is open (a body class hook).
  useEffect(() => {
    document.body.classList.add("simple-deepwork-active");
    return () => document.body.classList.remove("simple-deepwork-active");
  }, []);

  // The deep-work player is always the single warm "one task, one sheet"
  // cockpit, so the two-column coaching panel is permanently off.
  const showPanel = false;
  const simpleMode = true;

  // ── Core progress ──
  const [currentStep, setCurrentStep] = useState<Step>(isCompleted ? 6 : 1);
  const [recentlyCompletedStep, setRecentlyCompletedStep] = useState<number | null>(null);
  const [stepHint, setStepHint] = useState<string | null>(null);
  const [stepDurations] = useState<Record<number, number>>({});
  const [jot, setJot] = useState("");
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [showRecap, setShowRecap] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Quick note (panel scratch pad — separate from reflection jot) ──
  const [quickNote, setQuickNote] = useState("");

  // ── Session tracking ──
  const [attempts, setAttempts] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState<string[]>([]);

  // ── Concept engagement gate: user must restate the concept before QC ──
  const [conceptRead, setConceptRead] = useState(false);
  const [conceptRevealed, setConceptRevealed] = useState(false);
  const [conceptRestate, setConceptRestate] = useState("");

  // ── Quick Check — think-first timer ──
  const [qcSelected, setQcSelected] = useState<number | null>(null);
  const [qcShown, setQcShown] = useState(false);
  const [qcThinkDone, setQcThinkDone] = useState(false);
  const [qcThinkCountdown, setQcThinkCountdown] = useState<number | null>(null);

  // ── Guided reveals — strictly sequential ──
  const [guidedReveals, setGuidedReveals] = useState<
    Record<number, { attempted: boolean; hint: boolean; solution: boolean }>
  >({});

  // Locked self-report verdict per guided example — set once, then idempotent.
  const [guidedResult, setGuidedResult] = useState<Record<number, { correct: boolean }>>({});

  // ── Quiz wrong-answer mini-reflection ──
  const [quizWrongExplains, setQuizWrongExplains] = useState<Record<number, string>>({});

  // ── Try It — self-report with think-first ──
  const [tryGates, setTryGates] = useState<Record<number, boolean>>({});
  const [tryThinkReady, setTryThinkReady] = useState<Record<number, boolean>>({});
  const [trySelfReported, setTrySelfReported] = useState<Record<number, { correct: boolean }>>({});
  const [tryConfidence, setTryConfidence] = useState<Record<number, Confidence>>({});

  // ── Practice stepper ──
  const [practiceIdx, setPracticeIdx] = useState(0);
  const [practiceGate, setPracticeGate] = useState(false);
  const [practiceChecked, setPracticeChecked] = useState<
    Record<number, { correct: boolean; solutionShown: boolean }>
  >({});

  // ── Mistake-memory Reps: items missed earlier THIS session, re-drilled. ──
  const [missedItems, setMissedItems] = useState<PracticeItem[]>([]);

  // ── Quiz per question ──
  const [quizSingle, setQuizSingle] = useState<Record<number, number>>({});
  const [quizRevealed, setQuizRevealed] = useState<Record<number, boolean>>({});

  // ── Confidence calibration ──
  const [calibration, setCalibration] = useState<CalibrationEntry[]>([]);
  const [qcConfidence, setQcConfidence] = useState<Confidence | null>(null);
  const [quizConfidence, setQuizConfidence] = useState<Record<number, Confidence>>({});

  // ── Lock-in "Understood / Still shaky" verdict per MISSED Prove-It concept.
  // Keyed by quiz index; set once at Lock-in, locked after the first click
  // (mirrors the WI-1 self-report lock). Threaded into LessonCompletion so the
  // server schedules the matching problem-mapped review_item on the SRS ladder.
  const [understanding, setUnderstanding] = useState<Record<number, "understood" | "shaky">>({});

  // ── Session started flag (for the deliberate "Begin" gate) ──
  const [sessionStarted, setSessionStarted] = useState(true);

  // ── Pause / exit confirmation ──
  const [showPauseDialog, setShowPauseDialog] = useState(false);

  // ── Adaptive dwell timer ──
  const [dwellTime, setDwellTime] = useState(8);

  // ── Struggle intervention (3+ same-type mistakes on same step) ──
  const [interventionShown, setInterventionShown] = useState<Record<number, boolean>>({});

  // ── Session momentum (last 3 answers) ──
  const [recentAnswers, setRecentAnswers] = useState<boolean[]>([]);

  // ── Hooks ──
  const timer = useStopwatch({ autoStart: false });
  const mistakeTracker = useMistakeTracker();
  // No gamification: there is no streak currency in the deep-work player.
  const streakCurrent = 0;

  // Reset step-specific state when lesson changes (defensive — remount edges).
  useEffect(() => {
    setConceptRead(false);
    setConceptRevealed(false);
    setTryConfidence({});
  }, [lesson.id]);

  const focusLessons = getLessonsForFocus(lesson.focus);
  const lessonIndex = focusLessons.findIndex((l) => l.id === lesson.id);
  const lessonNumber = lessonIndex >= 0 ? lessonIndex + 1 : null;

  const inferMistakeType = (note?: string): MistakeType => {
    if (!note) return "calculation";
    const n = note.toLowerCase();
    if (n.includes("sign") || n.includes("negative") || n.includes("absolute") || n.includes("subtract")) return "attention";
    if (n.includes("order") || n.includes("pemdas") || n.includes("sequence") || n.includes("step-by-step")) return "calculation";
    if (n.includes("understand") || n.includes("concept") || n.includes("meaning") || n.includes("why")) return "conceptual";
    if (n.includes("read") || n.includes("misread") || n.includes("condition") || n.includes("careful") || n.includes("convert")) return "misunderstanding";
    return "calculation";
  };

  // ── Smarter coaching — pattern-aware, not formulaic ──
  const generateCoachingTips = useCallback((): string[] => {
    const tips: string[] = [];
    const commonType = mistakeTracker.getMostCommonMistakeType();
    const stepName = STEP_LABELS[currentStep] || "this section";

    if (attempts === 0) return [];

    const qcCorrect = qcSelected !== null && qcShown && qcSelected === lesson.quiz[0]?.correct;
    const practiceDone = Object.keys(practiceChecked).length;
    const practiceRight = Object.values(practiceChecked).filter((v) => v.correct).length;

    if (qcCorrect && practiceDone > 0 && practiceRight < practiceDone) {
      tips.push("You understood the concept — the mistakes are in execution. Slow down and verify each step on paper.");
    } else if (!qcCorrect && practiceDone > 0 && practiceRight === practiceDone) {
      tips.push("Good recovery — you corrected after the quick check. The concept clicked on the second pass.");
    }

    if (commonType.count > 0) {
      const mtype = commonType.type as MistakeType;
      if (mtype === "attention") {
        tips.push(`Your errors involve sign handling in ${stepName} — double-check every negative before moving to the next step.`);
      } else if (mtype === "conceptual") {
        tips.push(`Review the core concept again. Your ${stepName} answers suggest a gap in understanding, not just a slip.`);
      } else if (mtype === "calculation") {
        tips.push(`Work ${stepName} problems line by line and check each line before writing the next. Rush is the enemy.`);
      } else if (mtype === "misunderstanding") {
        tips.push(`Read ${stepName} questions twice before answering. Look for key terms that change the meaning.`);
      }
    }

    const acc = attempts > 0 ? Math.round((correct / attempts) * 100) : 0;
    if (acc === 100 && attempts >= 3) {
      tips.push("Perfect streak — you've got this. Keep the pace and stay focused.");
    } else if (acc < 40 && attempts >= 3) {
      tips.push("Slow down significantly. Try re-reading the concept before answering more.");
    }

    const practiceAccuracy = practiceDone > 0 ? Math.round((practiceRight / practiceDone) * 100) : null;
    if (practiceAccuracy !== null && practiceAccuracy < 60 && currentStep === 4) {
      tips.push("Practice accuracy is low — go back to the worked example and trace through it step by step before continuing.");
    }

    return tips.slice(0, 3);
  }, [attempts, correct, currentStep, mistakeTracker, qcSelected, qcShown, practiceChecked, lesson.quiz]);

  // ── Helpers ──
  const recordAttempt = useCallback(
    (wasCorrect: boolean, mistakeNote?: string) => {
      setAttempts((a) => a + 1);
      if (wasCorrect) setCorrect((c) => c + 1);
      setRecentAnswers((prev) => [...prev, wasCorrect].slice(-3));
      if (mistakeNote) {
        setMistakes((prev) =>
          prev.includes(mistakeNote) ? prev : [...prev, mistakeNote].slice(0, 4),
        );
        mistakeTracker.recordMistake({
          sectionId: `step-${currentStep}`,
          sectionType: STEP_LABELS[currentStep] || "step",
          questionId: mistakeNote.slice(0, 30),
          type: inferMistakeType(mistakeNote),
          userAnswer: "",
          correctAnswer: "",
          context: mistakeNote,
          attempts: 1,
        });
      }
    },
    [currentStep, mistakeTracker],
  );

  // ── Derived: struggle intervention for current step ──
  const getStepIntervention = (step: number): string | null => {
    if (interventionShown[step]) return null;
    const sectionId = `step-${step}`;
    const stepMistakes = mistakeTracker.getMistakesForSection(sectionId);
    const typeCounts: Record<string, number> = {};
    stepMistakes.forEach((m) => {
      typeCounts[m.type] = (typeCounts[m.type] || 0) + 1;
    });
    const worst = Object.entries(typeCounts).sort(([, a], [, b]) => b - a)[0];
    if (!worst || worst[1] < 3) return null;
    const msgs: Record<string, string> = {
      calculation: "Work each step on paper before answering",
      attention: "Check your signs — they're the most common trap here",
      conceptual: "This means the concept needs another read",
    };
    return msgs[worst[0]] ?? msgs.calculation;
  };

  const STEP_HINTS: Record<number, string> = {
    2: "Work through each problem yourself first",
    3: "Same idea — your work, paper first",
    4: "One at a time. Think before you check.",
    5: "Prove you got it",
    6: "What sticks? What slipped?",
  };

  const advanceTo = (s: Step) => {
    // The player renders one step at a time (visibleStep uses ===), so there is
    // no step beyond the last (TOTAL_STEPS-1 = 6). Advancing to a phantom step 7
    // would hide the Lock-in reflection and strand the session.
    if (s >= TOTAL_STEPS) return;
    if (!canAdvanceTo(s)) return;

    const old = currentStep;

    setRecentlyCompletedStep(old);
    setTimeout(() => setRecentlyCompletedStep(null), 600);

    const hint = STEP_HINTS[s];
    if (hint) {
      setStepHint(hint);
      setTimeout(() => setStepHint(null), 2500);
    }

    if (s > old) {
      const stepMistakes = mistakeTracker.getMistakesForSection(`step-${old}`);
      const stepWrong = stepMistakes.length;
      const stepRight = attempts - stepWrong;
      const stepAcc = attempts > 0 ? stepRight / attempts : 0.75;
      if (stepAcc < 0.6) setDwellTime(12);
      else if (stepAcc >= 0.9) setDwellTime(5);
      else setDwellTime(8);
      setInterventionShown((prev) => ({ ...prev, [old]: false }));
    }

    setCurrentStep(s);
  };

  const gateState = (): GateState => ({
    currentStep,
    conceptRead,
    qcShown,
    qcThinkDone,
    anyGuidedDone,
    anyTryDone,
    allPracticeDone,
    allQuizDone,
  });
  const canAdvanceTo = (s: Step): boolean => canAdvanceToGate(s, gateState());
  const getStepDisabledReason = (s: Step): string | undefined =>
    getStepDisabledReasonGate(s, gateState());
  // One-task-one-screen: show only the active step (the rail is the map/history).
  const visibleStep = (n: number): boolean => (showRecap ? false : currentStep === n);

  // ── Quick Check — self-paced arm (no auto countdown). ──
  const handleQuickCheckStart = () => {
    if (qcThinkCountdown !== null) return;
    setQcThinkCountdown(0);
  };

  useEffect(() => {
    if (qcThinkCountdown === null || qcThinkCountdown <= 0) return;
    const t = setTimeout(() => {
      setQcThinkCountdown((c) => (c !== null ? c - 1 : null));
    }, 1000);
    return () => clearTimeout(t);
  }, [qcThinkCountdown]);

  const handleQuickCheck = (opt: number) => {
    if (qcSelected !== null) return;
    if (!qcConfidence) return;
    timer.start();
    setQcSelected(opt);
    setQcShown(true);
    setQcThinkDone(false);
    const expected = lesson.quiz[0]?.correct ?? 1;
    const ok = opt === expected;
    setCalibration((c) => [...c, { confidence: qcConfidence, correct: ok }]);
    recordAttempt(ok, !ok ? "Absolute value" : undefined);
    if (!ok) {
      const q = lesson.quiz[0];
      if (q) setMissedItems((prev) => dedupeMiss(prev, { prompt: q.q, solution: q.options[q.correct], explanation: q.explain }));
    }
    setTimeout(() => setQcThinkDone(true), dwellMs(2));
  };

  // ── Guided reveals — V3 "two-beat reveal": solution first, then explanation.
  const toggleGuided = (i: number, key: "attempted" | "hint" | "solution") => {
    setGuidedReveals((prev) => {
      const cur = prev[i] || { attempted: false, hint: false, solution: false };
      const next = { ...cur, attempted: true };
      if (key !== "attempted") next[key] = !cur[key];
      return { ...prev, [i]: next };
    });
  };

  const showFullSolution = (i: number) => {
    setGuidedReveals((prev) => ({
      ...prev,
      [i]: { attempted: true, hint: true, solution: true },
    }));
  };

  const markGuided = (i: number, ok: boolean) => {
    if (isLocked(guidedResult, i)) return; // lock: record a guided verdict exactly once
    timer.start();
    setGuidedResult((prev) => ({ ...prev, [i]: { correct: ok } }));
    setGuidedReveals((prev) => ({
      ...prev,
      [i]: { ...(prev[i] || { attempted: false, hint: false, solution: false }), attempted: true },
    }));
    recordAttempt(ok, !ok ? `Guided: ${lesson.workedExamples[i]?.problem.slice(0, 40)}` : undefined);
  };

  // ── Paper-first dwell timers (minimum think time) ──
  const [guidedDwellDone, setGuidedDwellDone] = useState(false);
  const [tryDwellDone, setTryDwellDone] = useState(false);
  const [practiceDwellDone, setPracticeDwellDone] = useState(false);
  const [guidedIdx, setGuidedIdx] = useState(0);

  useEffect(() => {
    if (currentStep === 2) {
      setGuidedDwellDone(false);
      const t = setTimeout(() => setGuidedDwellDone(true), dwellMs(dwellTime));
      return () => clearTimeout(t);
    }
  }, [currentStep, dwellTime, guidedIdx]);

  useEffect(() => {
    if (currentStep === 3) {
      setTryDwellDone(false);
      const t = setTimeout(() => setTryDwellDone(true), dwellMs(dwellTime));
      return () => clearTimeout(t);
    }
  }, [currentStep, dwellTime]);

  useEffect(() => {
    if (currentStep === 4) {
      setPracticeDwellDone(false);
      const t = setTimeout(() => setPracticeDwellDone(true), dwellMs(dwellTime));
      return () => clearTimeout(t);
    }
  }, [currentStep, practiceIdx, dwellTime]);

  // ── Try It — self-report with think-first ──
  const handleTryGate = (i: number) => {
    setTryGates((prev) => ({ ...prev, [i]: true }));
    setTryThinkReady((prev) => ({ ...prev, [i]: false }));
  };

  const handleTryThinkDone = (i: number) => {
    setTryThinkReady((prev) => ({ ...prev, [i]: true }));
  };

  const handleTryConfidence = (i: number, c: Confidence) => {
    setTryConfidence((prev) => ({ ...prev, [i]: c }));
    setTryThinkReady((prev) => ({ ...prev, [i]: true }));
  };

  const handleTrySelfReport = (i: number, ok: boolean) => {
    if (isLocked(trySelfReported, i)) return; // lock: one verdict per you-try item
    setTrySelfReported((prev) => ({ ...prev, [i]: { correct: ok } }));
    recordAttempt(ok, !ok ? `Try: ${practicePrompt(lesson.tryIt[i]).slice(0, 50)}` : undefined);
    if (!ok && lesson.tryIt[i]) setMissedItems((prev) => dedupeMiss(prev, lesson.tryIt[i]));
    setCalibration((c) => [...c, { confidence: tryConfidence[i] ?? "think", correct: ok }]);
  };

  // ── Practice — self-report only ──
  const checkPractice = (ok: boolean) => {
    if (isLocked(practiceChecked, practiceIdx)) return; // lock: one verdict per rep
    setPracticeChecked((prev) => ({ ...prev, [practiceIdx]: { correct: ok, solutionShown: true } }));
    // The Reps step renders repsSource[practiceIdx] (the session's misses first,
    // then a couple of authored reps) — so the recorded miss-note must key off
    // the SAME item the learner saw, not lesson.practice[practiceIdx] (a
    // different, unshifted array). Mislabelling here mis-attributed the miss.
    recordAttempt(ok, !ok ? practicePrompt(repsSource[practiceIdx]).slice(0, 50) : undefined);
  };

  const nextPractice = () => {
    if (practiceIdx < repsSource.length - 1) {
      setPracticeIdx((p) => p + 1);
    }
  };

  // ── Quiz per-question ──
  const handleQuizAnswer = (qi: number, oi: number) => {
    if (quizRevealed[qi]) return;
    setQuizSingle((prev) => ({ ...prev, [qi]: oi }));
  };

  const checkQuizQuestion = (qi: number) => {
    if (quizRevealed[qi] || quizSingle[qi] === undefined) return;
    const conf = quizConfidence[qi];
    if (!conf) return;
    setQuizRevealed((prev) => ({ ...prev, [qi]: true }));
    const isCorrect = quizSingle[qi] === lesson.quiz[qi]?.correct;
    // quiz[0] is the Quick Check question (already scored + calibrated at step 1);
    // skip it here so it isn't double-counted in the verdict or the accuracy stat.
    if (qi !== 0) {
      setCalibration((c) => [...c, { confidence: conf, correct: isCorrect }]);
      recordAttempt(isCorrect, !isCorrect ? `Quiz: ${lesson.quiz[qi]?.q.slice(0, 40)}` : undefined);
    }
  };

  // ── Lock-in verdict per missed concept — "Got it now" / "Still shaky".
  // Locks after the first click (mirrors markGuided / handleTrySelfReport /
  // checkPractice). Never blocks finishing; an unanswered miss stays "shaky".
  const markUnderstanding = (qi: number, understood: boolean) => {
    if (isLocked(understanding, qi)) return; // record exactly one verdict per concept
    setUnderstanding((prev) => ({ ...prev, [qi]: understood ? "understood" : "shaky" }));
  };

  // ── Jot (ephemeral — surfaced via onReflect; persisted to notes later) ──
  const saveReflection = useCallback(() => {
    if (!jot.trim()) return;
    setSaveStatus("saving");
    onReflect?.(jot);
    setTimeout(() => setSaveStatus("saved"), 300);
  }, [jot, onReflect]);

  const handleJotChange = (val: string) => {
    setJot(val);
    setSaveStatus("idle");
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (val.trim()) {
      debounceRef.current = setTimeout(() => {
        setSaveStatus("saved");
      }, 1200);
    }
  };

  const handleQuickNoteChange = (val: string) => {
    setQuickNote(val);
  };

  // ── Derived state: engagement gates ──
  const anyGuidedDone = Object.entries(guidedReveals).some(([, v]) => v.attempted);
  const anyTryDone = Object.keys(trySelfReported).length > 0;
  // Reps drills the session's misses FIRST, then up to 2 authored practice reps.
  const repsSource = [...missedItems, ...lesson.practice.slice(0, 2)];
  const allPracticeDone = repsSource.length === 0 || Object.keys(practiceChecked).length >= repsSource.length;
  const allQuizDone = Object.keys(quizRevealed).length >= lesson.quiz.length;
  const hasJot = jot.trim().length > 0;
  const canFinish = allQuizDone && hasJot;

  const getNextAction = (): { label: string; enabled: boolean; action: () => void } => {
    if (showRecap) return { label: "Continue", enabled: true, action: () => onComplete?.(buildStats()) };
    if (!sessionStarted) return { label: "Start session →", enabled: true, action: () => { setSessionStarted(true); setCurrentStep(1); } };
    if (currentStep < 1) return { label: "Start → The idea", enabled: true, action: () => advanceTo(1) };
    if (currentStep < 2) {
      if (!conceptRevealed) return { label: "Reveal the idea to begin", enabled: false, action: () => {} };
      if (!conceptRead) return { label: "Write your summary first", enabled: false, action: () => {} };
      if (!(qcShown && qcThinkDone)) return { label: "Answer the quick check to continue", enabled: false, action: () => {} };
      return { label: "Continue to Guided →", enabled: true, action: () => advanceTo(2) };
    }
    if (currentStep < 3) {
      if (!anyGuidedDone) return { label: "Work through a guided problem above", enabled: false, action: () => {} };
      return { label: "Continue to You try →", enabled: true, action: () => advanceTo(3) };
    }
    if (currentStep < 4) {
      if (!anyTryDone) return { label: "Try at least one problem above", enabled: false, action: () => {} };
      return { label: "Continue to Reps →", enabled: true, action: () => advanceTo(4) };
    }
    if (currentStep < 5) {
      if (!allPracticeDone) return { label: `Complete ${lesson.practice.length - Object.keys(practiceChecked).length} more reps`, enabled: false, action: () => {} };
      return { label: "Continue to Prove it →", enabled: true, action: () => advanceTo(5) };
    }
    if (currentStep < 6) {
      if (!allQuizDone) return { label: "Answer all Prove It questions", enabled: false, action: () => {} };
      return { label: "Continue to Lock it in →", enabled: true, action: () => advanceTo(6) };
    }
    if (currentStep < 7) {
      return { label: allQuizDone ? "Lock it in" : "Finish Prove It first", enabled: allQuizDone, action: () => { if (allQuizDone) advanceTo(7); } };
    }
    return { label: canFinish ? "Finish session" : "Write a reflection first", enabled: canFinish, action: handleComplete };
  };

  const nextAction = getNextAction();

  // ── Keyboard navigation ──
  useLessonKeyboard({
    currentStep,
    totalSteps: learnv3 ? TOTAL_MOVEMENTS : TOTAL_STEPS,
    sessionStarted,
    canAdvance: nextAction.enabled && currentStep < TOTAL_STEPS - 1,
    onAdvance: () => {
      if (!sessionStarted) {
        setSessionStarted(true);
        setCurrentStep(1);
      } else {
        nextAction.action();
      }
    },
    onPause: () => setShowPauseDialog(true),
    onJumpToStep: learnv3
      ? (n) => { const idx = MOVEMENT_TO_FIRST_STEP[n - 1]; if (canAdvanceTo(idx)) advanceTo(idx); }
      : (step) => { const idx = step - 1; if (canAdvanceTo(idx)) advanceTo(idx); },
    disabled: showRecap || showPauseDialog,
    swallowFocusToggle: true,
  });

  const handleComplete = () => { if (canFinish) setShowRecap(true); };
  const buildStats = (): SessionStats => ({
    quizScore: correctQuiz,
    quizTotal: totalQuiz,
    accuracy: attempts > 0 ? Math.round((correct / attempts) * 100) : 0,
    timeSeconds: timer.time,
    topMistakeType: commonMistakeType.count > 0 ? (commonMistakeType.type as string) : null,
  });

  // Assemble the per Prove-It payload for the persistence layer.
  const buildCompletion = (): LessonCompletion => ({
    timeSpentSeconds: timer.time,
    scorePercent: quizScorePercent,
    attempts: lesson.quiz.flatMap<ProveItAttempt>((q, i) => {
      if (!quizRevealed[i] || quizSingle[i] === undefined) return [];
      const isCorrect = quizSingle[i] === q.correct;
      return [
        {
          proveItIndex: i,
          isCorrect,
          selected: quizSingle[i] ?? null,
          confidence: quizConfidence[i] ?? null,
          mistakeType: isCorrect ? null : inferMistakeType(q.topic ?? q.q),
          // Correct → no review needed (null). Missed → the learner's Lock-in
          // verdict; default false (still-shaky → due tomorrow) when unanswered.
          understood: isCorrect ? null : understanding[i] === "understood",
        },
      ];
    }),
  });

  const confirmComplete = () => {
    saveReflection();
    const stats = buildStats();
    onComplete?.(stats, buildCompletion());
  };

  const shortPlaceholder = lesson.reflectPrompt
    .split(/[.?!]\s/)[0].replace(/^["']|["']$/g, "").substring(0, 100);
  const placeholderText = shortPlaceholder.length < lesson.reflectPrompt.length
    ? shortPlaceholder + "..." : shortPlaceholder;

  // Quiz stats
  const totalQuiz = lesson.quiz.length;
  const correctQuiz = lesson.quiz.filter((q, i) => quizRevealed[i] && quizSingle[i] === q.correct).length;
  const quizScorePercent = totalQuiz > 0 ? Math.round((correctQuiz / totalQuiz) * 100) : 0;
  const quizGrade: "strong" | "ok" | "needs-work" = quizScorePercent >= 80 ? "strong" : quizScorePercent >= 50 ? "ok" : "needs-work";

  // ── Step timeline data ──
  const stepTimeline = STEP_LABELS.map((label, i) => ({
    index: i,
    label,
    status: currentStep > i ? ("done" as const) : currentStep === i ? ("current" as const) : ("upcoming" as const),
  }));

  // ── Coaching tips ──
  const coachingTips = generateCoachingTips();

  // ── Disabled reason for next action ──
  const getDisabledReason = (): string | undefined => {
    if (showRecap) return undefined;
    if (!sessionStarted) return undefined;
    if (currentStep < 1) return undefined;
    if (currentStep < 2 && !conceptRevealed) return "Reveal the idea, then restate it in your own words.";
    if (currentStep < 2 && !conceptRead) return "Read the idea and write a one-line summary in your own words.";
    if (currentStep < 2 && !(qcShown && qcThinkDone)) return "Answer the quick check and wait for the explanation.";
    if (currentStep < 3 && !anyGuidedDone) return "Attempt at least one guided problem (paper first, then self-report).";
    if (currentStep < 4 && !anyTryDone) return "Work through at least one You-try problem on paper and self-report.";
    if (currentStep < 5 && !allPracticeDone) return `Complete all ${lesson.practice.length} reps (self-report each).`;
    if (currentStep < 6 && !allQuizDone) return `Answer and check all ${totalQuiz} Prove It questions.`;
    if (currentStep < 7 && !allQuizDone) return "Finish Prove It before locking in.";
    if (currentStep >= 7 && !canFinish) return "Write a reflection to finish the session.";
    return undefined;
  };

  // ── Common mistake type for panels/recap ──
  const commonMistakeType = mistakeTracker.getMostCommonMistakeType();

  // ── Debrief text ──
  const getDebriefText = (): string => {
    if (attempts === 0) return "";
    const acc = Math.round((correct / attempts) * 100);
    if (acc >= 90) return "Excellent session — you demonstrated strong understanding throughout.";
    if (acc >= 70) return "Solid work. You understand most of the material — review the spots where you slipped.";
    if (acc >= 50) return "You're getting there. The idea needs another pass — focus on the weak spots below before moving on.";
    return "This material needs more reps. Go back to the idea and worked examples before your next session.";
  };

  return {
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
    coachingTips,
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
    getDisabledReason,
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
    handleQuickNoteChange,
    handleQuizAnswer,
    handleTryGate,
    handleTrySelfReport,
    handleTryThinkDone,
    handleTryConfidence,
    hasJot,
    jot,
    lessonIndex,
    lessonNumber,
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
    quickNote,
    quizConfidence,
    quizGrade,
    quizRevealed,
    quizScorePercent,
    quizSingle,
    quizWrongExplains,
    recentAnswers,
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
    showFullSolution,
    showPanel,
    showPauseDialog,
    showRecap,
    simpleMode,
    stepHint,
    stepTimeline,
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
  };
}
