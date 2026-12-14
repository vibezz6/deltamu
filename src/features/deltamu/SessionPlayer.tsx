"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Flag,
  Flame,
  Lightbulb,
  Sparkles,
  Timer,
} from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { checkMathAnswer } from "./answerCheck";
import { ConceptLab } from "./ConceptLab";
import { hasConceptLab } from "./conceptLabMath";
import { LessonDiagram } from "./LessonDiagram";
import { WorkedExampleCard } from "./WorkedExampleCard";
import { difficultyForMastery, difficultyLabel } from "./difficulty";
import { generateProblem } from "./generators";
import { LESSON_TRANSFER_PATTERNS } from "./lessonTransfer";
import { QuickCheck } from "./QuickCheck";
import { drillProblemSeed } from "./quickCheckSeeds";
import { DOMAIN_LABELS, getDependents, getNode } from "./graph";
import { MASTERY_THRESHOLD, recordAttempt } from "./mastery";
import { formatQuizCountdown, quizCountdown, quizQuestionLimitMs } from "./quizClock";
import { diagnoseMistake, generateFreshTwin } from "./mentor";
import { activeMistakeSlips, decrementMistakeSlip, listSlipRepairTargets, recordMistakeSlip } from "./storage";
import { AnswerPreview } from "./AnswerPreview";
import { describeExpectedFormat } from "./answerFormat";
import { applyInputFieldEdit, deleteBeforeCursor, insertIntoField } from "./fieldEdit";
import { formatChoiceToMath } from "./MathFormat";
import { MathKeypad } from "./MathKeypad";
import { MathWorkbench, ScratchpadToggle, WorkbenchLayout } from "./MathWorkbench";
import {
  activeKnowledgePoint,
  interludeOnAdvance,
  STAGE_STRIP_LABELS,
  type InterludeStage,
  type KnowledgePoint,
  type SeenInterludes,
} from "./lessonStages";
import {
  isKeyboardActivation,
  sessionKeyAction,
  type SessionKeyTarget,
  type SessionPhase,
} from "./sessionKeys";
import {
  parseSeedFromProblemId,
  readFlaggedProblems,
  upsertFlaggedProblem,
} from "./flaggedProblems";
import { useWorkbenchPrefs } from "./workbenchPrefs";
import {
  aggregateQuizDiagnostics,
  formatFireCreditSummary,
  getDueReviewNodes,
  pickInterleavedReviewNodeIds,
  pickMixedQuizNodeIds,
  type QuizTopicDiagnostic,
} from "./taskFeed";
import type { FluencyBand, GeneratedProblem } from "./types";
import { useDeltaMuState } from "./useDeltaMuState";

interface SessionPlayerProps {
  mode: "lesson" | "review" | "quiz" | "slips";
  nodeId?: string;
  tier?: number;
}

interface FeedbackState {
  correct: boolean;
  fluency: FluencyBand;
  xpEarned: number;
  masteryDelta: number;
  responseSec: number;
  userAnswer: string;
  fireCredited: string[];
  assisted: boolean;
  rescuedTitles?: string[];
  timedOut?: boolean;
  scheduledForReview?: boolean;
}

const PACE_LABELS: Record<FluencyBand, string> = {
  fast: "Fast pace",
  steady: "Steady pace",
  slow: "Slow pace",
};

function describeKeyTarget(target: EventTarget | null): SessionKeyTarget | null {
  if (!(target instanceof HTMLElement)) return null;
  const insideLinkOrButton = target.closest("a, button") !== null;
  const insideWorkbench = target.closest("[data-workbench]") !== null;
  const insideFlagNote = target.closest("[data-flag-note]") !== null;
  if (target instanceof HTMLInputElement) {
    return {
      tagName: target.tagName,
      inputType: target.type,
      isContentEditable: target.isContentEditable,
      insideLinkOrButton,
      insideWorkbench,
      insideFlagNote,
    };
  }
  return {
    tagName: target.tagName,
    isContentEditable: target.isContentEditable,
    insideLinkOrButton,
    insideWorkbench,
    insideFlagNote,
  };
}

/** Lesson item 1 and every third review item. A pinned core pattern still wins. */
const FORCED_OPENER_PATTERN: Record<string, string> = {
  "derivatives-power-chain": "difference-quotient",
  "limits-continuity": "canceled-limit",
  "definite-integrals": "ftc-both-bounds",
  "derivative-applications": "interval-extremum",
};

const EMPTY_PROBLEM: GeneratedProblem = {
  id: "empty",
  nodeId: "",
  prompt: "",
  answer: "",
  acceptableAnswers: [],
  choices: [],
  hint: "",
  steps: [],
  targetSeconds: 30,
};

function FlagProblemBar({
  flagged,
  note,
  noteStatus,
  onNoteChange,
  onSaveNote,
}: {
  flagged: boolean;
  note: string;
  noteStatus: string | null;
  onFlag: () => void;
  onNoteChange: (value: string) => void;
  onSaveNote: () => void;
}) {
  if (!flagged) return null;

  return (
    <div
      data-flag-problem=""
      className="mt-4 flex min-w-0 max-w-full flex-wrap items-center gap-2 border-t border-[var(--hairline)] pt-3"
    >
      <p aria-live="polite" className="text-xs text-[var(--muted)]">
        Flagged
      </p>
      <input
        type="text"
        data-flag-note="true"
        aria-label="Flag note"
        placeholder="Optional note (what looked off?)"
        maxLength={160}
        value={note}
        onChange={(event) => onNoteChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          event.stopPropagation();
          onSaveNote();
        }}
        className="min-h-11 min-w-0 w-full max-w-full flex-1 basis-full border border-[var(--hairline)] bg-[var(--sunken)] px-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] sm:basis-64 sm:w-auto"
      />
      <button
        type="button"
        onClick={onSaveNote}
        className="inline-flex min-h-11 items-center border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
      >
        Save note
      </button>
      {noteStatus ? (
        <p aria-live="polite" className="text-xs text-[var(--muted)]">
          {noteStatus}
        </p>
      ) : null}
    </div>
  );
}

const STAGE_MARKS = ["01 Warm-up", "02 Core", "03 Mastery"] as const;

function KnowledgePointStrip({ active }: { active: KnowledgePoint }) {
  return (
    <nav aria-label="Knowledge points" className="min-w-0 max-w-full">
      <ol className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        {STAGE_STRIP_LABELS.map((label, index) => {
          const point = (index + 1) as KnowledgePoint;
          const current = point === active;
          const done = point < active;
          const mark = done ? `${STAGE_MARKS[index]} ✓` : STAGE_MARKS[index];
          return (
            <li
              key={label}
              aria-current={current ? "step" : undefined}
              data-stage={mark}
              className={[
                "inline-flex min-h-8 items-center border-b-2 px-0.5 text-[0px] before:font-mono before:text-[11px] before:uppercase before:leading-4 before:tracking-[0.08em] before:content-[attr(data-stage)]",
                current
                  ? "border-[var(--cyan)] text-[var(--ink)] before:text-[var(--ink)]"
                  : done
                    ? "border-[var(--ok)] text-[var(--ok)] before:text-[var(--ok)]"
                    : "border-transparent text-[var(--muted)] before:text-[var(--muted)]",
              ].join(" ")}
            >
              {label}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function StudioHud({
  title,
  sector,
  exitHref = "/today",
  exitVisual = "← Universe",
  exitShort = "←",
  exitAria = "Today",
  points,
  meta,
  actions,
}: {
  title: string;
  sector: string;
  exitHref?: string;
  exitVisual?: string;
  exitShort?: string;
  exitAria?: string;
  points?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <>
      <div className="flex min-w-0 max-w-full items-center gap-2">
        <Link
          href={exitHref}
          aria-label={exitAria}
          className="inline-flex min-h-11 shrink-0 items-center px-1 text-[13px] text-[var(--muted)] hover:text-[var(--ink)]"
        >
          <span className="sm:hidden">{exitShort}</span>
          <span className="hidden sm:inline">{exitVisual}</span>
        </Link>
        <span className="hidden h-4 w-px shrink-0 bg-[var(--hairline)] sm:block" aria-hidden />
        <p className="min-w-0 max-w-[42vw] truncate font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink)] sm:max-w-[16rem] lg:max-w-xs">
          <span className="text-[var(--muted)]">{sector}</span>
          <span> · {title}</span>
        </p>
      </div>
      {points ? (
        <div className="order-last flex w-full min-w-0 justify-start lg:order-none lg:w-auto lg:flex-1 lg:justify-center">
          {points}
        </div>
      ) : (
        <div className="hidden min-w-0 flex-1 lg:block" />
      )}
      <div className="ml-auto flex min-w-0 max-w-full flex-wrap items-center justify-end gap-1.5">
        {meta}
        {actions}
      </div>
    </>
  );
}

function sectorCode(tier: number | undefined): string {
  const value = typeof tier === "number" && tier > 0 ? tier : 0;
  return `SEC-${String(value).padStart(2, "0")}`;
}

function refreshedMemoryLine(nodeIds: string[]): string | null {
  const titles = nodeIds
    .map((id) => getNode(id)?.shortTitle)
    .filter((title): title is string => Boolean(title));
  if (titles.length === 0) return null;
  return `Refreshed earlier memory: ${titles.join(", ")}.`;
}

function FireCreditNote({ nodeIds }: { nodeIds: string[] }) {
  const memoryLine = refreshedMemoryLine(nodeIds);
  const credit = formatFireCreditSummary(nodeIds.length);
  if (!memoryLine && !credit) return null;
  return (
    <div className="mt-5 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--ok)_35%,var(--hairline))] bg-[var(--bg)] p-4">
      {memoryLine ? (
        <p className="flex items-start gap-1.5 text-sm text-[var(--ink)]">
          <Flame className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ok)]" aria-hidden />
          <span>{memoryLine}</span>
        </p>
      ) : null}
      {credit ? (
        <p className={memoryLine ? "mt-2 text-sm text-[var(--ok)]" : "text-sm text-[var(--ok)]"}>
          {credit}
        </p>
      ) : null}
    </div>
  );
}

const QUIZ_BAND_LABEL: Record<QuizTopicDiagnostic["band"], string> = {
  "needs-repair": "Needs Repair",
  steady: "Steady",
  fast: "Fast",
};

const QUIZ_BAND_CLASS: Record<QuizTopicDiagnostic["band"], string> = {
  "needs-repair": "text-[var(--warn)]",
  steady: "text-[var(--muted)]",
  fast: "text-[var(--ok)]",
};

function QuizDiagnosticBreakdown({
  topics,
}: {
  topics: QuizTopicDiagnostic[];
}) {
  if (topics.length === 0) return null;
  return (
    <section className="os-frame mt-5 min-w-0 p-4" aria-label="Mastery Exam Diagnostic Breakdown">
      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
        Mastery Exam Diagnostic Breakdown
      </p>
      <ul className="mt-3 space-y-2">
        {topics.map((topic) => (
          <li
            key={topic.nodeId}
            className="flex min-w-0 flex-col gap-2 border border-[var(--hairline)] bg-[var(--sunken)] p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <p className="break-words text-sm font-semibold text-[var(--ink)]">{topic.title}</p>
              <p className="tabular mt-1 font-mono text-xs text-[var(--muted)]">
                {(topic.avgResponseMs / 1000).toFixed(1)}s · {topic.correct}/{topic.attempts}
              </p>
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span
                className={`font-mono text-[11px] uppercase tracking-[0.12em] ${QUIZ_BAND_CLASS[topic.band]}`}
              >
                {QUIZ_BAND_LABEL[topic.band]}
              </span>
              <Link
                href={topic.href}
                className="inline-flex min-h-11 items-center bg-[var(--accent)] px-3 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
              >
                {topic.band === "needs-repair" ? "Repair Now →" : "Practice"}
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SessionPlayer({ mode, nodeId, tier }: SessionPlayerProps) {
  const { state, ready, commitState } = useDeltaMuState();
  const {
    open: scratchpadOpen,
    paper: scratchpadPaper,
    tab: workbenchTab,
    setOpen: setScratchpadOpen,
    setPaper: setScratchpadPaper,
    setTab: setWorkbenchTab,
    toggleOpen: toggleScratchpad,
  } = useWorkbenchPrefs();
  const node = nodeId ? getNode(nodeId) : undefined;

  const isReview = mode === "review";
  const isQuiz = mode === "quiz";
  const isSlips = mode === "slips";
  const isInterleaved = isReview && nodeId === undefined;
  const quizTier =
    typeof tier === "number" && Number.isInteger(tier) && tier >= 1 && tier <= 10
      ? tier
      : undefined;

  // Lessons start on the "learn" card unless already mastered/reviewing.
  // Slip repair starts in the drill so a cleared pattern is never a Learn card.
  const [phase, setPhase] = useState<SessionPhase>(
    isReview || isQuiz || isSlips ? "drill" : "learn",
  );
  const [seenInterludes, setSeenInterludes] = useState<SeenInterludes>({
    point2: false,
    point3: false,
  });
  const [interludeStage, setInterludeStage] = useState<InterludeStage>(2);
  const [answerMode, setAnswerMode] = useState<"type" | "choice">("type");
  const [functionsPinned, setFunctionsPinned] = useState<boolean | null>(null);
  const [typed, setTyped] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [sessionXp, setSessionXp] = useState(0);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionTotal, setSessionTotal] = useState(0);
  const [fireSummary, setFireSummary] = useState<string[]>([]);
  const [seedBase] = useState(() => Math.floor(Math.random() * 100000) + 1);
  const [twin, setTwin] = useState<GeneratedProblem | null>(null);
  const [pinnedPatternId, setPinnedPatternId] = useState<string | null>(null);
  const [stepCursor, setStepCursor] = useState(1);
  const [guideCursor, setGuideCursor] = useState(0);
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(() => new Set());
  const [flagNoteDraft, setFlagNoteDraft] = useState("");
  const [flagNoteStatus, setFlagNoteStatus] = useState<string | null>(null);
  const startTimeRef = useRef<number>(Date.now());
  const inputRef = useRef<HTMLInputElement | null>(null);
  const nextBtnRef = useRef<HTMLButtonElement | null>(null);
  const focusAnswerRef = useRef(false);
  const twinSalt = useRef(0);
  const attemptLock = useRef(false);
  const priorScoreRef = useRef(0);
  const submitGestureRef = useRef(false);
  const submitGestureFrameRef = useRef<number | null>(null);
  const [quizStartedAt, setQuizStartedAt] = useState(0);
  const [quizNowMs, setQuizNowMs] = useState(0);
  const [quizOutcomes, setQuizOutcomes] = useState<
    Array<{ nodeId: string; correct: boolean; responseMs: number; fluency: FluencyBand }>
  >([]);

  const clearSubmitGesture = useCallback(() => {
    submitGestureRef.current = false;
    if (submitGestureFrameRef.current !== null) {
      cancelAnimationFrame(submitGestureFrameRef.current);
      submitGestureFrameRef.current = null;
    }
  }, []);

  const quizNodes = useMemo(
    () => (isQuiz ? pickMixedQuizNodeIds(state, 5, quizTier) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isQuiz, ready, quizTier],
  );

  const reviewNodes = useMemo(
    () => (isInterleaved ? pickInterleavedReviewNodeIds(state) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isInterleaved, ready],
  );

  const slipTargets = useMemo(
    () => (isSlips && ready ? listSlipRepairTargets(state) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isSlips, ready],
  );

  const activeNodeId: string | undefined = isSlips
    ? slipTargets[questionIndex]?.nodeId
    : isInterleaved
      ? reviewNodes[questionIndex]
      : isQuiz
        ? quizNodes[questionIndex % Math.max(1, quizNodes.length)] ?? "place-value"
        : nodeId ?? "place-value";

  const activeNode = activeNodeId ? getNode(activeNodeId) : undefined;

  // Locked to this question. `ready` reads hydrated mastery; a later score
  // change during feedback must not rebuild the problem on screen.
  const questionDifficulty = useMemo(
    () => {
      const record = activeNodeId ? state.mastery[activeNodeId] : undefined;
      if (isReview || isQuiz || isSlips) {
        return record ? difficultyForMastery(record.masteryScore) : 2;
      }
      return difficultyForMastery(record?.masteryScore ?? 0);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeNodeId, questionIndex, phase, ready],
  );

  const baseProblem: GeneratedProblem = useMemo(() => {
    if (!activeNodeId) return EMPTY_PROBLEM;
    const opensForcedPattern =
      !isQuiz &&
      !isSlips &&
      !isInterleaved &&
      ((mode === "lesson" && questionIndex === 0) ||
        (mode === "review" && questionIndex % 3 === 0));
    const patternId =
      pinnedPatternId ??
      (opensForcedPattern ? FORCED_OPENER_PATTERN[activeNodeId] : undefined);
    return generateProblem(
      activeNodeId,
      drillProblemSeed(seedBase, activeNodeId, questionIndex),
      questionDifficulty,
      patternId,
    );
  }, [
    activeNodeId,
    isInterleaved,
    isQuiz,
    isSlips,
    mode,
    pinnedPatternId,
    questionDifficulty,
    questionIndex,
    seedBase,
  ]);
  const problem = twin ?? baseProblem;
  const formatCue = describeExpectedFormat(problem);

  useEffect(() => {
    setFlaggedIds(new Set(readFlaggedProblems().map((item) => item.id)));
  }, []);

  useEffect(() => {
    setFlagNoteDraft("");
    setFlagNoteStatus(null);
  }, [problem.id]);

  useEffect(() => {
    if (phase === "drill" && !feedback) {
      startTimeRef.current = Date.now();
    }
    if (!feedback) {
      attemptLock.current = false;
      clearSubmitGesture();
    }
  }, [clearSubmitGesture, phase, questionIndex, feedback]);

  useEffect(() => {
    if (!isQuiz || phase !== "drill") return;
    const started = Date.now();
    setQuizStartedAt(started);
    setQuizNowMs(started);
  }, [isQuiz, mode, phase, questionIndex, tier]);

  useEffect(() => {
    if (!isQuiz || phase !== "drill" || feedback || quizStartedAt === 0) return;
    const id = window.setInterval(() => {
      setQuizNowMs(Date.now());
    }, 250);
    return () => window.clearInterval(id);
  }, [feedback, isQuiz, phase, quizStartedAt]);

  useEffect(() => {
    clearSubmitGesture();
  }, [clearSubmitGesture, mode, nodeId, tier]);

  const currentMastery = node ? state.mastery[node.id] : undefined;
  const masteryPct = currentMastery?.masteryScore ?? 0;
  const goalReached =
    (isQuiz && sessionTotal >= 5) ||
    (isInterleaved && reviewNodes.length > 0 && sessionTotal >= reviewNodes.length) ||
    (isSlips && slipTargets.length > 0 && sessionTotal >= slipTargets.length) ||
    (isReview && !isInterleaved && sessionCorrect >= 3) ||
    (!isQuiz &&
      !isReview &&
      !isSlips &&
      (activeNodeId
        ? (state.mastery[activeNodeId]?.masteryScore ?? 0) >= MASTERY_THRESHOLD
        : false));

  const submitAnswer = useCallback(
    (rawInput: string, opts?: { timedOut?: boolean }) => {
      if (!activeNodeId || feedback || attemptLock.current) return;
      attemptLock.current = true;
      const timedOut = opts?.timedOut === true;
      const limitMs = quizQuestionLimitMs(problem.targetSeconds);
      const responseMs = timedOut
        ? limitMs
        : Math.max(400, Date.now() - startTimeRef.current);
      const correct = timedOut
        ? false
        : checkMathAnswer(
            rawInput,
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          );

      const priorScore = state.mastery[activeNodeId]?.masteryScore ?? 0;
      const wasMastered = state.mastery[activeNodeId]?.status === "mastered";
      priorScoreRef.current = priorScore;
      const assisted = isQuiz ? false : guideCursor > 0;
      const outcome = recordAttempt(state, activeNodeId, {
        correct,
        responseMs,
        kind: isQuiz ? "quiz" : isReview ? "review" : "lesson",
        assisted,
      });

      let persisted = outcome.state;
      if (!correct && rawInput.trim()) {
        const slip = diagnoseMistake(problem, rawInput);
        if (slip) {
          persisted = recordMistakeSlip(persisted, {
            patternId: slip.patternId,
            nodeId: activeNodeId,
            diagnosis: slip.diagnosis,
          });
        }
      } else if (isSlips && correct && !assisted) {
        persisted = decrementMistakeSlip(persisted, activeNodeId);
      }

      const latestEvent = persisted.events[0];
      commitState(persisted, latestEvent ? [latestEvent] : []);

      setSessionXp((x) => x + outcome.xpEarned);
      setSessionTotal((t) => t + 1);
      if (correct) setSessionCorrect((c) => c + 1);
      if (outcome.fireCreditedNodeIds.length > 0) {
        setFireSummary((prev) =>
          Array.from(new Set([...prev, ...outcome.fireCreditedNodeIds])),
        );
      }
      if (isQuiz) {
        setQuizOutcomes((prev) => [
          ...prev,
          {
            nodeId: activeNodeId,
            correct,
            responseMs,
            fluency: outcome.fluency,
          },
        ]);
      }

      setStepCursor(1);
      const rescuedTitles: string[] = [];
      if (!correct && outcome.rescuedNodeIds.length > 0) {
        for (const id of outcome.rescuedNodeIds) {
          const title = getNode(id)?.shortTitle.trim() ?? "";
          if (!title || rescuedTitles.includes(title)) continue;
          rescuedTitles.push(title);
        }
      }
      setFeedback({
        correct,
        fluency: outcome.fluency,
        xpEarned: outcome.xpEarned,
        masteryDelta: outcome.updatedNode.masteryScore - priorScore,
        responseSec: Number((responseMs / 1000).toFixed(1)),
        userAnswer: rawInput,
        fireCredited: outcome.fireCreditedNodeIds,
        assisted,
        ...(rescuedTitles.length > 0 ? { rescuedTitles } : {}),
        ...(timedOut ? { timedOut: true } : {}),
        ...(isQuiz && !correct && wasMastered ? { scheduledForReview: true } : {}),
      });
    },
    [activeNodeId, commitState, feedback, guideCursor, isQuiz, isReview, isSlips, problem, state],
  );

  useEffect(() => {
    if (!isQuiz || phase !== "drill" || feedback) return;
    if (quizStartedAt === 0) return;
    const countdown = quizCountdown({
      startedAt: quizStartedAt,
      limitMs: quizQuestionLimitMs(problem.targetSeconds),
      now: quizNowMs,
    });
    if (!countdown.expired || attemptLock.current) return;
    submitAnswer("", { timedOut: true });
  }, [
    feedback,
    isQuiz,
    phase,
    problem.targetSeconds,
    quizNowMs,
    quizStartedAt,
    submitAnswer,
  ]);

  const handleNextProblem = useCallback(() => {
    clearSubmitGesture();
    const scoreAfter = activeNodeId ? (state.mastery[activeNodeId]?.masteryScore ?? 0) : 0;
    const advance = interludeOnAdvance({
      mode,
      goalReached,
      scoreBefore: priorScoreRef.current,
      scoreAfter,
      seen: seenInterludes,
    });

    if (advance.kind === "complete") {
      setPinnedPatternId(null);
      setGuideCursor(0);
      setPhase("complete");
      return;
    }

    if (advance.kind === "interlude") {
      setPinnedPatternId(null);
      setSeenInterludes(advance.seen);
      setInterludeStage(advance.stage);
      setPhase("interlude");
      return;
    }

    setPinnedPatternId(null);
    setGuideCursor(0);
    setTwin(null);
    setStepCursor(1);
    setFeedback(null);
    setShowHint(false);
    setTyped("");
    if (isQuiz) {
      const started = Date.now();
      setQuizStartedAt(started);
      setQuizNowMs(started);
    }
    setQuestionIndex((i) => i + 1);
  }, [activeNodeId, clearSubmitGesture, goalReached, isQuiz, mode, seenInterludes, state.mastery]);

  const handleContinueInterlude = useCallback(() => {
    clearSubmitGesture();
    const core =
      mode === "lesson" && interludeStage === 2 && activeNodeId
        ? LESSON_TRANSFER_PATTERNS[activeNodeId]?.core
        : undefined;
    setPinnedPatternId(core ?? null);
    setTwin(null);
    setFeedback(null);
    setShowHint(false);
    setTyped("");
    setStepCursor(1);
    setGuideCursor(0);
    setQuestionIndex((i) => i + 1);
    setPhase("drill");
  }, [activeNodeId, clearSubmitGesture, interludeStage, mode]);

  const saveFlag = useCallback(
    (note: string) => {
      if (!activeNodeId || problem.id === EMPTY_PROBLEM.id) return;
      const difficulty = problem.difficulty ?? questionDifficulty;
      const next = upsertFlaggedProblem({
        id: problem.id,
        nodeId: problem.nodeId,
        patternId: problem.patternId ?? null,
        seed: parseSeedFromProblemId(problem.id, problem.nodeId, difficulty),
        difficulty,
        prompt: problem.prompt,
        answer: problem.answer,
        userAnswer: feedback ? feedback.userAnswer : typed,
        note,
        createdAt: Date.now(),
      });
      setFlaggedIds(new Set(next.map((item) => item.id)));
    },
    [activeNodeId, feedback, problem, questionDifficulty, typed],
  );

  const handleFreshTwin = useCallback(() => {
    clearSubmitGesture();
    twinSalt.current += 1;
    const next = generateFreshTwin(
      problem,
      (seedBase + questionIndex * 7919 + twinSalt.current * 104729) >>> 0,
    );
    setTwin(next);
    setGuideCursor(0);
    setStepCursor(1);
    setFeedback(null);
    setShowHint(false);
    setTyped("");
  }, [clearSubmitGesture, problem, questionIndex, seedBase]);

  useEffect(() => {
    if (isInterleaved && reviewNodes.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const action = sessionKeyAction({
        key: e.key,
        metaKey: e.metaKey,
        ctrlKey: e.ctrlKey,
        altKey: e.altKey,
        repeat: e.repeat,
        isComposing: e.isComposing,
        phase,
        hasFeedback: feedback !== null,
        answerMode,
        choiceCount: problem.choices.length,
        target: describeKeyTarget(e.target),
        advanceArmed: !submitGestureRef.current,
        hintsEnabled: !isQuiz,
      });
      if (action === "ignore") return;
      e.preventDefault();
      if (action === "check") {
        if (typed.trim()) {
          submitGestureRef.current = true;
          submitAnswer(typed);
        }
        return;
      }
      if (action === "advance") {
        if (submitGestureRef.current) return;
        handleNextProblem();
        return;
      }
      if (action === "continueInterlude") {
        handleContinueInterlude();
        return;
      }
      if (action === "hint") {
        setShowHint((open) => !open);
        return;
      }
      const choice = problem.choices[action.choice];
      if (choice !== undefined) submitAnswer(choice);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    answerMode,
    feedback,
    handleContinueInterlude,
    handleNextProblem,
    isInterleaved,
    isQuiz,
    phase,
    problem.choices,
    reviewNodes.length,
    submitAnswer,
    typed,
  ]);

  useEffect(() => {
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key !== "Enter") return;
      if (submitGestureFrameRef.current !== null) {
        cancelAnimationFrame(submitGestureFrameRef.current);
      }
      submitGestureFrameRef.current = requestAnimationFrame(() => {
        submitGestureFrameRef.current = null;
        submitGestureRef.current = false;
      });
    };
    const onBlur = () => {
      clearSubmitGesture();
    };
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      if (submitGestureFrameRef.current !== null) {
        cancelAnimationFrame(submitGestureFrameRef.current);
        submitGestureFrameRef.current = null;
      }
    };
  }, [clearSubmitGesture]);

  useEffect(() => {
    if (!focusAnswerRef.current || answerMode !== "type") return;
    const el = inputRef.current;
    if (!el) return;
    focusAnswerRef.current = false;
    el.focus();
  }, [answerMode, phase, typed]);

  useEffect(() => {
    if (phase === "drill" && feedback) {
      nextBtnRef.current?.focus({ preventScroll: true });
    }
  }, [feedback, phase]);

  const applyStepAnswer = (value: string) => {
    focusAnswerRef.current = true;
    setAnswerMode("type");
    setTyped(value);
  };

  const insertToken = (token: string, cursorOffset?: number) => {
    applyInputFieldEdit(inputRef.current, typed, setTyped, (value, start, end) =>
      insertIntoField(value, start, end, token, cursorOffset),
    );
  };

  const backspaceToken = () => {
    applyInputFieldEdit(inputRef.current, typed, setTyped, deleteBeforeCursor);
  };

  if ((isInterleaved || isSlips || isQuiz) && !ready) {
    return <div className="min-h-[70vh] min-w-0" aria-busy="true" />;
  }

  if (isInterleaved && reviewNodes.length === 0) {
    return (
      <div className="min-h-dvh bg-[var(--bg)] px-4 py-8">
      <div className="os-frame os-frame-focal mx-auto w-full min-w-0 max-w-xl p-6 sm:p-8">
        <p className="prep-meta">DeltaMu · Interleaved Review</p>
        <h1 className="prep-display mt-2">Nothing is ready to mix yet</h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
          Interleaved review mixes mastered topics in one sitting. Continue on
          Today&rsquo;s Feed, and this queue will be here once a topic is mastered.
        </p>
        <Link
          href="/today"
          className="mt-6 inline-flex min-h-11 items-center gap-2 bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
        >
          <span>Back to Today&rsquo;s Feed</span>
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
      </div>
    );
  }

  if (isSlips && slipTargets.length === 0) {
    return (
      <div className="min-h-dvh bg-[var(--bg)] px-4 py-8">
      <div className="os-frame os-frame-focal mx-auto w-full min-w-0 max-w-xl p-6 sm:p-8">
        <p className="prep-meta">DeltaMu · Slip Repair</p>
        <h1 className="prep-display mt-2">No recurring slips to repair</h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
          Recurring slips show up here after a miss. Keep practicing, and this
          sprint will be ready when a pattern comes back.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/today"
            className="inline-flex min-h-11 items-center gap-2 bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
          >
            <span>Today&rsquo;s Feed</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <Link
            href="/map"
            className="inline-flex min-h-11 items-center gap-2 border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] hover:border-[var(--ink)]"
          >
            <span>Knowledge Map</span>
          </Link>
        </div>
      </div>
      </div>
    );
  }

  if (!isQuiz && !isInterleaved && !isSlips && !node) {
    return (
      <div className="min-h-dvh bg-[var(--bg)] px-4 py-8">
      <div className="os-frame mx-auto w-full min-w-0 max-w-xl p-6">
        <h1 className="text-lg font-semibold text-[var(--ink)]">Topic not found</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          That concept ID doesn&rsquo;t exist in the DeltaMu graph.
        </p>
        <Link
          href="/map"
          className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--accent)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          <span>Back to Knowledge Map</span>
        </Link>
      </div>
      </div>
    );
  }

  // =========================================================================
  // PHASE 1: LEARN CARD (Core Idea + 2 Worked Examples)
  // =========================================================================
  if (phase === "learn" && node) {
    return (
      <WorkbenchLayout
        open={scratchpadOpen}
        spacing="space-y-6"
        workbench={
          <MathWorkbench
            paper={scratchpadPaper}
            onPaperChange={setScratchpadPaper}
            problemKey={`learn:${node.id}`}
            tab={workbenchTab}
            onTabChange={setWorkbenchTab}
            onUseAnswer={applyStepAnswer}
            reference={node}
          />
        }
        onClose={() => setScratchpadOpen(false)}
        header={
          <StudioHud
            title={node.shortTitle}
            sector={sectorCode(node.tier)}
            points={
              mode === "lesson" ? (
                <KnowledgePointStrip
                  active={activeKnowledgePoint({
                    phase: "learn",
                    masteryScore: masteryPct,
                    interludeStage,
                  })}
                />
              ) : null
            }
            meta={
              <span className="tabular font-mono text-[11px] text-[var(--muted)]">
                Target {node.targetSeconds}s
              </span>
            }
            actions={<ScratchpadToggle pressed={scratchpadOpen} onClick={toggleScratchpad} />}
          />
        }
      >
        <section className="min-w-0 max-w-full border border-[var(--hairline)] bg-[var(--surface)] p-5 sm:p-7">
          <p className="prep-meta">Step 1 · Learn the Concept</p>
          <h1 className="atelier-serif mt-1.5 text-3xl font-normal tracking-tight text-[var(--ink)] sm:text-[2.125rem]">
            {node.title}
          </h1>

          <div className="mt-4 min-w-0 space-y-3 border-t border-[var(--hairline)] pt-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
              Core Idea
            </p>
            <p className="text-[15px] leading-relaxed text-[var(--ink)]">
              <MathText text={node.idea} />
            </p>
            {node.calculusBridge ? (
              <div className="min-w-0 max-w-full overflow-x-auto pt-1">
                <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-[var(--ochre)]">
                  Why Calculus needs this
                </p>
                <p className="mt-1 min-w-0 max-w-full text-sm leading-relaxed text-[var(--muted)]">
                  <MathText text={node.calculusBridge} />
                </p>
              </div>
            ) : null}
            {node.formula ? (
              <div className="min-w-0 max-w-full overflow-x-auto border-y border-[var(--hairline)] py-3 text-center text-base text-[var(--ink)]">
                <MathText text={`$$${node.formula}$$`} />
              </div>
            ) : null}
            {hasConceptLab(node.id) ? (
              <ConceptLab key={node.id} nodeId={node.id} />
            ) : node.diagram ? (
              <LessonDiagram diagram={node.diagram} />
            ) : null}
          </div>

          <div className="mt-6 space-y-3.5">
            <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.15em] text-[var(--muted)]">
              Worked Examples
            </h2>
            {node.workedExamples.map((ex, i) => (
              <WorkedExampleCard
                key={ex.title}
                example={ex}
                kicker={`Example ${i + 1} · ${ex.title}`}
              />
            ))}
          </div>

          <QuickCheck key={node.id} nodeId={node.id} />

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-4">
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href={`/mentor?topic=${encodeURIComponent(node.id)}`}
                className="inline-flex min-h-11 items-center text-xs font-medium text-[var(--muted)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--ink)]"
              >
                Ask AI Mentor
              </Link>
              {node.lessonSlug ? (
                <Link
                  href={`/learn/${node.lessonSlug}`}
                  className="inline-flex min-h-11 items-center gap-1.5 text-xs text-[var(--muted)] hover:text-[var(--ink)]"
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden />
                  <span>Prefer the paper-first desk sitting?</span>
                </Link>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => setPhase("drill")}
              className="inline-flex min-h-11 items-center gap-2 bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span>Start Mastery Practice</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </section>
      </WorkbenchLayout>
    );
  }

  // =========================================================================
  // LESSON INTERLUDE (Knowledge Point 2 or 3)
  // =========================================================================
  if (phase === "interlude" && node) {
    const example = node.workedExamples[1];
    return (
      <WorkbenchLayout
        open={scratchpadOpen}
        spacing="space-y-5"
        workbench={
          <MathWorkbench
            paper={scratchpadPaper}
            onPaperChange={setScratchpadPaper}
            problemKey={`interlude:${node.id}:${interludeStage}`}
            tab={workbenchTab}
            onTabChange={setWorkbenchTab}
            onUseAnswer={applyStepAnswer}
            reference={node}
          />
        }
        onClose={() => setScratchpadOpen(false)}
        header={
          <StudioHud
            title={node.shortTitle}
            sector={sectorCode(node.tier)}
            points={
              mode === "lesson" ? (
                <KnowledgePointStrip
                  active={activeKnowledgePoint({
                    phase: "interlude",
                    masteryScore: masteryPct,
                    interludeStage,
                  })}
                />
              ) : null
            }
            meta={
              <>
                <span className="tabular inline-flex items-center gap-1 font-mono text-[11px] text-[var(--muted)]">
                  <Timer className="h-3.5 w-3.5" aria-hidden />
                  <span>Target {node.targetSeconds}s</span>
                </span>
                <span className="tabular font-mono text-[11px] text-[var(--muted)]">+{sessionXp} XP</span>
              </>
            }
            actions={<ScratchpadToggle pressed={scratchpadOpen} onClick={toggleScratchpad} />}
          />
        }
      >
        <section className="min-w-0 max-w-full border border-[var(--hairline)] bg-[var(--surface)] p-5 sm:p-7">
          {interludeStage === 2 ? (
            <>
              <p className="prep-meta">Knowledge Point 2</p>
              <h1 className="atelier-serif mt-1.5 text-3xl font-normal tracking-tight text-[var(--ink)] sm:text-[2.125rem]">
                Worked Example 2
              </h1>
              <p className="mt-1 text-sm text-[var(--muted)]">{node.title}</p>
              <div className="mt-5 min-w-0">
                <WorkedExampleCard example={example} kicker={example.title} />
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
                Take one calm pass through this example. The next problems use the same move.
              </p>
            </>
          ) : (
            <>
              <p className="prep-meta">Knowledge Point 3</p>
              <h1 className="atelier-serif mt-1.5 text-3xl font-normal tracking-tight text-[var(--ink)] sm:text-[2.125rem]">
                Key Takeaway
              </h1>
              <p className="mt-1 text-sm text-[var(--muted)]">{node.title}</p>
              <div className="mt-5 min-w-0 border border-[var(--hairline)] bg-[var(--sunken)] p-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
                  Idea
                </p>
                <p className="mt-1.5 text-base leading-relaxed text-[var(--ink)]">
                  <MathText text={node.idea} />
                </p>
                {node.formula ? (
                  <div className="mt-3 min-w-0 max-w-full overflow-x-auto border-t border-[var(--hairline)] pt-3">
                    <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
                      Formula
                    </p>
                    <div className="mt-1.5 text-base text-[var(--ink)]">
                      <MathText text={`$$${node.formula}$$`} />
                    </div>
                  </div>
                ) : null}
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
                Hold this idea, then prove it on fresh problems.
              </p>
            </>
          )}
          <div className="mt-8 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              autoFocus
              onClick={handleContinueInterlude}
              className="inline-flex min-h-11 max-w-full items-center gap-2 bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
            >
              <span>
                {interludeStage === 2 ? "Continue to Core Practice" : "Start Mastery Check"}
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
            </button>
          </div>
        </section>
      </WorkbenchLayout>
    );
  }

  // =========================================================================
  // PHASE 3: COMPLETE / MASTERY CELEBRATION
  // =========================================================================
  if (phase === "complete" && isSlips) {
    const acc = sessionTotal > 0 ? Math.round((sessionCorrect / sessionTotal) * 100) : 100;
    const remaining = activeMistakeSlips(state).length;
    return (
      <div className="mx-auto min-w-0 max-w-xl space-y-6 px-4 py-8">
        <section className="os-frame os-frame-focal min-w-0 p-6 sm:p-8">
          <div className="flex items-center gap-2 text-[var(--ok)]">
            <CheckCircle2 className="h-5 w-5" aria-hidden />
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.15em]">
              Slip Repair
            </span>
          </div>
          <h1 className="prep-display mt-2">Slip repair complete</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {remaining === 0 ? "No recurring slips left" : `${remaining} still open`}
          </p>
          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-3.5 text-center">
              <div className="text-[11px] text-[var(--muted)]">XP Earned</div>
              <div className="tabular mt-1 font-mono text-xl font-semibold text-[var(--accent)]">
                +{sessionXp}
              </div>
            </div>
            <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-3.5 text-center">
              <div className="text-[11px] text-[var(--muted)]">Accuracy</div>
              <div className="tabular mt-1 font-mono text-xl font-semibold text-[var(--ink)]">
                {acc}%
              </div>
            </div>
            <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-3.5 text-center">
              <div className="text-[11px] text-[var(--muted)]">Problems</div>
              <div className="tabular mt-1 font-mono text-xl font-semibold text-[var(--ink)]">
                {sessionTotal}
              </div>
            </div>
          </div>
          <FireCreditNote nodeIds={fireSummary} />
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/today"
              className="inline-flex min-h-11 items-center gap-2 bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
            >
              <span>Today&rsquo;s Feed</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link
              href="/map"
              className="inline-flex min-h-11 items-center gap-2 border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] hover:border-[var(--ink)]"
            >
              <span>Knowledge Map</span>
            </Link>
            {remaining > 0 ? (
              <Link
                href="/session/slips"
                className="inline-flex min-h-11 items-center gap-2 border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] hover:border-[var(--ink)]"
              >
                <span>Repair slips</span>
              </Link>
            ) : null}
          </div>
        </section>
      </div>
    );
  }

  if (phase === "complete") {
    const acc = sessionTotal > 0 ? Math.round((sessionCorrect / sessionTotal) * 100) : 100;
    const unlocked = node ? getDependents(node.id) : [];
    const stillMastered = node ? state.mastery[node.id]?.status === "mastered" : true;
    const quizTopics = isQuiz ? aggregateQuizDiagnostics(quizOutcomes) : [];
    const nextDueReviews =
      isReview && !isInterleaved
        ? getDueReviewNodes(state).filter((d) => d.node.id !== node?.id)
        : [];

    return (
      <div className="mx-auto min-w-0 max-w-xl space-y-6 px-4 py-8">
        <section className="os-frame os-frame-focal min-w-0 p-6 sm:p-8">
          <div className="flex items-center gap-2 text-[var(--ok)]">
            <CheckCircle2 className="h-5 w-5" aria-hidden />
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.15em]">
              {isQuiz
                ? "Mastery Quiz Complete"
                : isInterleaved
                  ? "Interleaved Review Complete"
                  : isReview
                    ? "Spaced Review Complete"
                    : "Concept Mastered"}
            </span>
          </div>

          <h1 className="prep-display mt-2">
            {isQuiz ? "Mixed Check Done" : isInterleaved ? "Review queue updated" : node?.title}
          </h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {isQuiz
              ? "Your FSRS retention intervals have been updated across the tested topics."
              : isInterleaved
                ? "Stability and due dates were updated for each topic in this sitting."
                : isReview
                  ? stillMastered
                    ? "Memory stability extended — this concept won't interrupt you until it starts to fade."
                    : "Review finished — give this one another quick pass soon to lock it back into mastered memory."
                  : "You proved speed and accuracy on fresh problems."}
          </p>

          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-3.5 text-center">
              <div className="text-[11px] text-[var(--muted)]">XP Earned</div>
              <div className="tabular mt-1 font-mono text-xl font-semibold text-[var(--accent)]">
                +{sessionXp}
              </div>
            </div>
            <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-3.5 text-center">
              <div className="text-[11px] text-[var(--muted)]">Accuracy</div>
              <div className="tabular mt-1 font-mono text-xl font-semibold text-[var(--ink)]">
                {acc}%
              </div>
            </div>
            <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-3.5 text-center">
              <div className="text-[11px] text-[var(--muted)]">Problems</div>
              <div className="tabular mt-1 font-mono text-xl font-semibold text-[var(--ink)]">
                {sessionTotal}
              </div>
            </div>
          </div>

          <FireCreditNote nodeIds={fireSummary} />
          <QuizDiagnosticBreakdown topics={quizTopics} />

          {!isQuiz && !isReview && unlocked.length > 0 ? (
            <div className="mt-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
                Downstream Skills
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {unlocked.map((d) => (
                  <Link
                    key={d.id}
                    href={`/session/${d.id}`}
                    className="inline-flex items-center gap-1 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)]"
                  >
                    <Sparkles className="h-3 w-3 text-[var(--accent)]" aria-hidden />
                    <span>{d.shortTitle}</span>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-8 flex flex-wrap gap-3">
            {isInterleaved ? (
              <Link
                href="/review"
                className="inline-flex min-h-11 items-center gap-2 bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
              >
                <span>Back to Review</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            ) : nextDueReviews.length > 0 ? (
              <Link
                href={`/session/${nextDueReviews[0].node.id}?mode=review`}
                className="inline-flex min-h-11 items-center gap-2 bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
              >
                <span>Next Review: {nextDueReviews[0].node.shortTitle}</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            ) : (
              <Link
                href="/today"
                className="inline-flex min-h-11 items-center gap-2 bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
              >
                <span>Back to Today&rsquo;s Feed</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            )}
            {isInterleaved || nextDueReviews.length > 0 ? (
              <Link
                href="/today"
                className="inline-flex min-h-11 items-center gap-2 border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] hover:border-[var(--ink)]"
              >
                <span>Today&rsquo;s Feed</span>
              </Link>
            ) : null}
            {isQuiz && sessionCorrect < sessionTotal ? (
              <Link
                href="/review"
                className="inline-flex min-h-11 items-center gap-2 border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] hover:border-[var(--ink)]"
              >
                <span>Review missed topics</span>
              </Link>
            ) : null}
            <Link
              href="/map"
              className="inline-flex min-h-11 items-center gap-2 border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] hover:border-[var(--ink)]"
            >
              <span>Knowledge Map</span>
            </Link>
          </div>
        </section>
      </div>
    );
  }

  // =========================================================================
  // PHASE 2: MASTERY DRILL
  // =========================================================================
  const progressValue = isSlips
    ? Math.min(100, Math.round((sessionTotal / Math.max(1, slipTargets.length)) * 100))
    : isQuiz
      ? Math.min(100, Math.round((sessionTotal / 5) * 100))
      : isInterleaved
        ? Math.min(100, Math.round((sessionTotal / Math.max(1, reviewNodes.length)) * 100))
        : isReview
          ? Math.min(100, Math.round((sessionCorrect / 3) * 100))
          : masteryPct;
  const problemOrdinal = Math.min(
    reviewNodes.length,
    sessionTotal + (feedback ? 0 : 1),
  );

  const quizLimitMs = quizQuestionLimitMs(problem.targetSeconds);
  const countdown = quizCountdown({
    startedAt: quizStartedAt,
    limitMs: quizLimitMs,
    now: quizNowMs,
  });

  const deltaLabel =
    feedback === null
      ? ""
      : isQuiz
        ? feedback.correct
          ? `Review extended · ${PACE_LABELS[feedback.fluency]}`
          : feedback.scheduledForReview
            ? "Scheduled for review"
            : "Reset interval"
        : isReview
          ? feedback.correct
            ? `Review extended · ${PACE_LABELS[feedback.fluency]}`
            : "Reset interval · Try another"
        : feedback.masteryDelta > 0
          ? `+${feedback.masteryDelta}% mastery · ${PACE_LABELS[feedback.fluency]}`
          : feedback.masteryDelta < 0
            ? `${feedback.masteryDelta}% mastery · Try another`
            : feedback.correct
              ? `100% mastered · ${PACE_LABELS[feedback.fluency]}`
              : "Try another";

  const attemptMemoryLine = feedback?.correct
    ? refreshedMemoryLine(feedback.fireCredited)
    : null;

  return (
    <WorkbenchLayout
      open={scratchpadOpen}
      spacing="space-y-5"
      workbench={
        <MathWorkbench
          paper={scratchpadPaper}
          onPaperChange={setScratchpadPaper}
          problemKey={`${problem.id}:d${questionDifficulty}`}
          tab={workbenchTab}
          onTabChange={setWorkbenchTab}
          onUseAnswer={applyStepAnswer}
          reference={isQuiz ? undefined : activeNode}
          graphPreset={problem.graphPreset}
        />
      }
      onClose={() => setScratchpadOpen(false)}
      header={
        <StudioHud
          title={
            isQuiz
              ? quizTier
                ? `Tier ${quizTier}`
                : "Quiz"
              : (activeNode?.shortTitle ?? "Session")
          }
          sector={sectorCode(isQuiz ? quizTier : activeNode?.tier)}
          points={
            mode === "lesson" ? (
              <KnowledgePointStrip
                active={activeKnowledgePoint({
                  phase: "drill",
                  masteryScore: masteryPct,
                  interludeStage,
                })}
              />
            ) : null
          }
          meta={
            <>
              {isQuiz ? (
                <span
                  role="timer"
                  aria-label="Time remaining"
                  className={
                    countdown.urgent || countdown.expired
                      ? "tabular inline-flex min-h-11 items-center gap-1 border border-[var(--warn)] bg-[var(--surface)] px-2.5 font-mono text-xs font-semibold text-[var(--warn)]"
                      : "tabular inline-flex min-h-11 items-center gap-1 border border-[var(--hairline)] bg-[var(--surface)] px-2.5 font-mono text-xs font-medium text-[var(--ink)]"
                  }
                >
                  <Timer className="h-3.5 w-3.5" aria-hidden />
                  {formatQuizCountdown(countdown.remainingMs)}
                </span>
              ) : (
                <span className="tabular inline-flex items-center gap-1 font-mono text-[11px] text-[var(--muted)]">
                  <Timer className="h-3.5 w-3.5" aria-hidden />
                  <span>
                    Target {(isInterleaved ? activeNode?.targetSeconds : problem.targetSeconds) ?? problem.targetSeconds}s
                  </span>
                </span>
              )}
              <span className="tabular font-mono text-[11px] text-[var(--muted)]">+{sessionXp} XP</span>
            </>
          }
          actions={
            <>
              {!isQuiz && !isReview && node && !feedback ? (
                <button
                  type="button"
                  onClick={() => {
                    setScratchpadOpen(true);
                    setWorkbenchTab("reference");
                  }}
                  aria-label="View Examples"
                  className="inline-flex min-h-11 items-center px-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--muted)] hover:text-[var(--ink)]"
                >
                  <span className="sm:hidden">Examples</span>
                  <span className="hidden sm:inline">View Examples</span>
                </button>
              ) : null}
              <ScratchpadToggle pressed={scratchpadOpen} onClick={toggleScratchpad} />
              {activeNodeId && problem.id !== EMPTY_PROBLEM.id && !flaggedIds.has(problem.id) ? (
                <button
                  type="button"
                  onClick={() => saveFlag("")}
                  aria-label="Flag problem"
                  className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 px-2 text-[var(--muted)] hover:text-[var(--ink)]"
                >
                  <Flag className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span className="hidden font-mono text-[11px] uppercase tracking-[0.08em] lg:inline">
                    Flag
                  </span>
                </button>
              ) : null}
            </>
          }
        />
      }
    >
      {/* Problem Card */}
      <section className="os-frame os-frame-focal min-w-0 max-w-full p-4 sm:p-6">
        <div className="mb-4 min-w-0 space-y-2">
          <div className="flex min-w-0 items-start justify-between gap-2">
            <h1 className="min-w-0 text-base font-semibold leading-snug text-[var(--ink)] sm:text-lg">
              {isSlips
                ? `Slip Repair · Problem ${Math.min(
                    slipTargets.length,
                    sessionTotal + (feedback ? 0 : 1),
                  )} of ${slipTargets.length}`
                : isInterleaved
                  ? `Interleaved Review · Problem ${problemOrdinal} of ${reviewNodes.length}`
                  : isQuiz
                    ? `${quizTier ? `Tier ${quizTier} Checkpoint` : "Mixed Mastery Quiz"} · Problem ${Math.min(5, sessionTotal + (feedback ? 0 : 1))} of 5`
                    : isReview
                      ? `Spaced Review · ${activeNode?.title ?? ""}`
                      : activeNode?.title}
            </h1>
            <span className="flex shrink-0 items-center gap-2">
              <span className="shrink-0 whitespace-nowrap border border-[var(--hairline)] px-2 py-0.5 font-mono text-[11px] text-[var(--muted)]">
                {difficultyLabel(questionDifficulty)}
              </span>
              <span className="tabular shrink-0 whitespace-nowrap font-mono text-[11px] text-[var(--ink)]">
                {progressValue}%
              </span>
            </span>
          </div>
          <div className="h-px w-full bg-[var(--hairline)]">
            <div className="h-px bg-[var(--ok)]" style={{ width: `${Math.max(4, progressValue)}%` }} />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
            {isInterleaved && activeNode
              ? `${activeNode.title} · ${DOMAIN_LABELS[activeNode.domain]}`
              : activeNode
                ? `Tier ${activeNode.tier} · ${activeNode.shortTitle}`
                : "Problem"}
          </span>

          {!feedback ? (
            <div className="flex border border-[var(--hairline)] bg-[var(--sunken)] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setAnswerMode("type")}
                className={
                  answerMode === "type"
                    ? "inline-flex min-h-11 items-center border border-[var(--hairline)] bg-[var(--surface)] px-3 font-medium text-[var(--ink)]"
                    : "inline-flex min-h-11 items-center border border-transparent px-3 text-[var(--muted)] hover:text-[var(--ink)]"
                }
              >
                Type
              </button>
              <button
                type="button"
                onClick={() => setAnswerMode("choice")}
                className={
                  answerMode === "choice"
                    ? "inline-flex min-h-11 items-center border border-[var(--hairline)] bg-[var(--surface)] px-3 font-medium text-[var(--ink)]"
                    : "inline-flex min-h-11 items-center border border-transparent px-3 text-[var(--muted)] hover:text-[var(--ink)]"
                }
              >
                Choices
              </button>
            </div>
          ) : null}
        </div>

        <div className="mt-3.5 text-lg font-medium leading-relaxed text-[var(--ink)] sm:mt-5">
          <MathText text={problem.prompt} />
        </div>

        {problem.diagram && (!feedback || feedback.correct) ? (
          <LessonDiagram diagram={problem.diagram} />
        ) : null}

        {showHint && !feedback && !isQuiz ? (
          <div className="mt-4 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-3.5 text-sm text-[var(--muted)]">
            <span className="font-semibold text-[var(--ink)]">Hint: </span>
            <MathText text={problem.hint} />
          </div>
        ) : null}

        {guideCursor > 0 && !feedback && !isQuiz ? (
          <div className="mt-4 min-w-0 max-w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-3.5">
            <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
              Guided step {guideCursor} of {problem.steps.length}
            </p>
            <ol
              aria-label="Guided steps"
              className="mt-2 min-w-0 max-w-full list-decimal space-y-1.5 pl-5 text-sm text-[var(--ink)]"
            >
              {problem.steps.slice(0, guideCursor).map((step, i) => (
                <li key={i} className="min-w-0 max-w-full overflow-x-auto">
                  <MathText text={step} />
                </li>
              ))}
            </ol>
            {guideCursor < problem.steps.length ? (
              <button
                type="button"
                onClick={() =>
                  setGuideCursor((n) => Math.min(problem.steps.length, n + 1))
                }
                className="mt-2 inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-[var(--accent)] hover:underline"
              >
                <span>Reveal next step</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </button>
            ) : (
              <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
                Guided solves stay below mastery (99% cap). A fresh twin on your own is what reaches 100%.
              </p>
            )}
          </div>
        ) : null}

        {!feedback ? (
          answerMode === "type" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (typed.trim()) submitAnswer(typed);
              }}
              className="mt-4 min-w-0 space-y-2.5 sm:mt-6 sm:space-y-3"
            >
              <input
                ref={inputRef}
                type="text"
                autoFocus
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder="Type your answer"
                aria-label="Answer input"
                aria-describedby={formatCue ? "answer-format-cue" : undefined}
                className="min-h-11 w-full rounded-[4px] border border-[var(--hairline)] bg-[var(--sunken)] px-3.5 py-2.5 font-mono text-base text-[var(--ink)] placeholder:text-[var(--muted)]"
              />
              {formatCue ? (
                <p id="answer-format-cue" className="font-mono text-[11px] text-[var(--muted)]">
                  {formatCue}
                </p>
              ) : null}

              <AnswerPreview value={typed} />

              <MathKeypad
                onInsert={insertToken}
                onBackspace={backspaceToken}
                tier={activeNode?.tier}
                pinned={functionsPinned}
                onPinnedChange={setFunctionsPinned}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 sm:gap-3">
                <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                  {!isQuiz ? (
                    <button
                      type="button"
                      onClick={() => setShowHint((h) => !h)}
                      className="inline-flex min-h-10 items-center gap-1.5 px-1 text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)]"
                    >
                      <Lightbulb className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden />
                      <span>{showHint ? "Hide hint" : "Need a hint?"}</span>
                    </button>
                  ) : null}
                  {!isQuiz && problem.steps.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setGuideCursor((n) => (n > 0 ? n : 1))}
                      className="inline-flex min-h-10 items-center gap-1.5 px-1 text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)]"
                    >
                      <span>Walk me through</span>
                    </button>
                  ) : null}
                </div>
                <button
                  type="submit"
                  disabled={!typed.trim()}
                  className="inline-flex min-h-11 items-center gap-2 border border-transparent bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:border-[var(--hairline)] disabled:bg-[var(--sunken)] disabled:text-[var(--muted)] disabled:hover:bg-[var(--sunken)]"
                >
                  <span>Check Answer</span>
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-6 space-y-4">
              <div className="grid gap-2.5 sm:grid-cols-2">
                {problem.choices.map((ch, idx) => (
                  <button
                    key={ch}
                    type="button"
                    aria-label={`Option ${idx + 1}: ${ch}`}
                    onClick={() => submitAnswer(ch)}
                    className="flex min-h-11 items-center gap-3 border border-[var(--hairline)] bg-[var(--sunken)] px-4 py-3 text-left text-base font-medium text-[var(--ink)] hover:border-[var(--ink)]"
                  >
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[var(--hairline)] bg-[var(--surface)] font-mono text-xs text-[var(--muted)]">
                      {idx + 1}
                    </span>
                    <span className="min-w-0">
                      <MathText text={formatChoiceToMath(ch)} />
                    </span>
                  </button>
                ))}
              </div>
              <div className="flex max-w-full flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                  {!isQuiz ? (
                    <button
                      type="button"
                      onClick={() => setShowHint((h) => !h)}
                      className="inline-flex min-h-10 min-w-0 items-center gap-1.5 px-1 text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)]"
                    >
                      <Lightbulb className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden />
                      <span>{showHint ? "Hide hint" : "Hint"}</span>
                      <span className="font-mono text-[10px] text-[var(--muted)]">H</span>
                    </button>
                  ) : null}
                  {!isQuiz && problem.steps.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setGuideCursor((n) => (n > 0 ? n : 1))}
                      className="inline-flex min-h-10 items-center gap-1.5 px-1 text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)]"
                    >
                      <span>Walk me through</span>
                    </button>
                  ) : null}
                </div>
                <span className="font-mono text-[10px] text-[var(--muted)]">1–4</span>
              </div>
            </div>
          )
        ) : (
          <div className="mt-6 space-y-4">
            {answerMode === "choice" ? (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {problem.choices.map((ch, idx) => {
                  const isCorrectChoice = checkMathAnswer(
                    ch,
                    problem.answer,
                    problem.acceptableAnswers,
                    problem.formatConstraint,
                  );
                  const isPickedWrong =
                    !feedback.correct && ch === feedback.userAnswer;
                  return (
                    <button
                      key={ch}
                      type="button"
                      disabled
                      aria-label={`Option ${idx + 1}: ${ch}`}
                      className={[
                        "flex min-h-11 items-center gap-3 border px-4 py-3 text-left text-base font-medium",
                        isCorrectChoice
                          ? "border-[var(--ok)] bg-[var(--surface)] text-[var(--ink)]"
                          : isPickedWrong
                            ? "border-[var(--ochre)] bg-[var(--surface)] text-[var(--ink)]"
                            : "border-[var(--hairline)] bg-[var(--sunken)] text-[var(--muted)]",
                      ].join(" ")}
                    >
                      <span
                        className={[
                          "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border font-mono text-xs",
                          isCorrectChoice
                            ? "border-[var(--ok)] text-[var(--ok)]"
                            : isPickedWrong
                              ? "border-[var(--ochre)] text-[var(--ochre)]"
                              : "border-[var(--hairline)] bg-[var(--surface)] text-[var(--muted)]",
                        ].join(" ")}
                      >
                        {idx + 1}
                      </span>
                      <span className="min-w-0">
                        <MathText text={formatChoiceToMath(ch)} />
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}

            <div
              className={[
                "border bg-[var(--surface)] p-4",
                feedback.correct
                  ? "border-[var(--hairline)] border-l-2 border-l-[var(--ok)]"
                  : "border-[var(--hairline)] border-l-2 border-l-[var(--cyan)]",
              ].join(" ")}
            >
              {!feedback.correct ? (
                <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--cyan)]">
                  AI Mentor // Diagnostic
                </p>
              ) : null}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold">
                  {feedback.correct ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-[var(--ok)]" aria-hidden />
                      <span className="text-[var(--ok)]">Correct</span>
                    </>
                  ) : (
                    <>
                      <span className="text-[var(--ochre)]">
                        {feedback.timedOut
                          ? "Time's up — correct answer is "
                          : "Not quite — correct answer is "}
                        <MathText text={formatChoiceToMath(problem.answer)} />
                      </span>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={[
                      "tabular border px-2.5 py-0.5 font-mono text-[11px] font-medium",
                      feedback.correct
                        ? "border-[var(--ok)] text-[var(--ok)]"
                        : "border-[var(--ochre)] text-[var(--ochre)]",
                    ].join(" ")}
                  >
                    {deltaLabel}
                  </span>
                  <span className="tabular font-mono text-xs text-[var(--muted)]">
                    {feedback.responseSec}s · +{feedback.xpEarned} XP
                  </span>
                </div>
              </div>

              {attemptMemoryLine ? (
                <p className="mt-3 text-sm leading-relaxed text-[var(--ink)]">{attemptMemoryLine}</p>
              ) : null}

              {!feedback.correct && feedback.rescuedTitles && feedback.rescuedTitles.length > 0 ? (
                <p className="mt-3 text-sm leading-relaxed text-[var(--ink)]">
                  {`Review next: ${feedback.rescuedTitles.join(", ")}.`}
                </p>
              ) : null}

              {feedback.correct && feedback.assisted ? (
                <p className="mt-3 text-sm leading-relaxed text-[var(--ink)]">
                  Solved with guided steps — try a fresh twin on your own to build mastery
                </p>
              ) : null}

              {!feedback.correct && feedback.userAnswer.trim() ? (
                <p className="mt-2 text-xs text-[var(--muted)]">
                  Your answer:{" "}
                  <span className="font-mono text-[var(--ink)]">
                    <MathText text={formatChoiceToMath(feedback.userAnswer)} />
                  </span>
                </p>
              ) : null}

              {!feedback.correct && problem.diagram ? (
                <LessonDiagram diagram={problem.diagram} />
              ) : null}

              {!feedback.correct ? (
                feedback.timedOut ? (
                  <p className="mt-3 text-sm leading-relaxed text-[var(--ink)]">
                    Time ran out before an answer was submitted. Walk through the steps below, then continue to the next problem.
                  </p>
                ) : (
                  <p className="mt-3 text-sm leading-relaxed text-[var(--ink)]">
                    <span className="font-semibold">What likely happened. </span>
                    <MathText
                      text={
                        diagnoseMistake(problem, feedback.userAnswer)?.diagnosis ??
                        "This one doesn't match a single common slip. Walk the steps one at a time and check the operation that undoes the last move."
                      }
                    />
                  </p>
                )
              ) : null}

              {!feedback.correct ? (
                <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
                  Step {Math.min(stepCursor, problem.steps.length)} of {problem.steps.length}
                </p>
              ) : null}

              <ol className="mt-2 space-y-1.5 border-l-2 border-[var(--hairline)] pl-3 text-sm text-[var(--ink)]">
                {(feedback.correct
                  ? problem.steps
                  : problem.steps.slice(0, stepCursor)
                ).map((step, i) => (
                  <li key={i}>
                    <MathText text={step} />
                  </li>
                ))}
              </ol>

              {!feedback.correct && stepCursor < problem.steps.length ? (
                <button
                  type="button"
                  onClick={() => setStepCursor((n) => Math.min(problem.steps.length, n + 1))}
                  className="mt-1 inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-[var(--accent)] hover:underline"
                >
                  <span>Next step</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </button>
              ) : null}

              {!feedback.correct && stepCursor >= problem.steps.length ? (
                <p className="text-xs text-[var(--muted)]">
                  That&rsquo;s the full solution. A fresh twin locks it in.
                </p>
              ) : null}
            </div>

            <div className="flex max-w-full flex-wrap items-center justify-between gap-x-3 gap-y-2">
              {!isQuiz && (!feedback.correct || feedback.assisted) ? (
                <button
                  type="button"
                  onClick={handleFreshTwin}
                  className={
                    feedback.correct && feedback.assisted
                      ? "inline-flex min-h-11 items-center gap-2 bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                      : "inline-flex min-h-11 items-center gap-2 border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] hover:border-[var(--ink)]"
                  }
                >
                  <span>Try a fresh twin</span>
                </button>
              ) : (
                <span className="font-mono text-[11px] text-[var(--muted)]">
                  Enter continues
                </span>
              )}
              <div className="ml-auto flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                {!isQuiz && (!feedback.correct || feedback.assisted) ? (
                  <span className="font-mono text-[11px] text-[var(--muted)]">
                    Enter continues
                  </span>
                ) : null}
                <button
                  ref={nextBtnRef}
                  type="button"
                  onClick={(event) => {
                    if (isKeyboardActivation(event.detail, submitGestureRef.current)) return;
                    handleNextProblem();
                  }}
                  className="inline-flex min-h-11 items-center gap-2 bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                >
                  <span>{goalReached ? "Finish Session" : "Next Problem"}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>
          </div>
        )}
        {phase === "drill" && activeNodeId && problem.id !== EMPTY_PROBLEM.id ? (
          <FlagProblemBar
            flagged={flaggedIds.has(problem.id)}
            note={flagNoteDraft}
            noteStatus={flagNoteStatus}
            onFlag={() => saveFlag("")}
            onNoteChange={(value) => {
              setFlagNoteDraft(value);
              setFlagNoteStatus(null);
            }}
            onSaveNote={() => {
              saveFlag(flagNoteDraft);
              setFlagNoteStatus("Note saved");
            }}
          />
        ) : null}
      </section>
    </WorkbenchLayout>
  );
}
