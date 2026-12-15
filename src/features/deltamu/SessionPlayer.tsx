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
  MoreHorizontal,
  PenTool,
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
import { MathKeypad, type MathKeypadMode } from "./MathKeypad";
import { MathWorkbench, ScratchpadToggle, WorkbenchLayout } from "./MathWorkbench";
import {
  interludeOnAdvance,
  type InterludeStage,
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

const MATH_SYNTAX_PATTERN = /[\\^/_*+()=<>√π]|sqrt|pi/i;

function shouldShowAnswerPreview(value: string): boolean {
  return MATH_SYNTAX_PATTERN.test(value);
}

function keypadModeForProblem(
  tier: number | undefined,
  problem: GeneratedProblem,
): MathKeypadMode {
  const answer = problem.answer ?? "";
  const needsAdvanced =
    (tier ?? 0) >= 7 ||
    /sin|cos|tan|ln|log|∞|±|\bi\b/i.test(answer) ||
    problem.formatConstraint === "standard-complex" ||
    problem.formatConstraint === "exact-trig" ||
    problem.formatConstraint === "exact-radian";
  if (needsAdvanced) return "full";

  const needsAlgebra =
    (tier ?? 0) >= 3 ||
    /[a-zA-Z^√π<>≥≤=]/.test(answer) ||
    (problem.formatConstraint !== undefined &&
      problem.formatConstraint !== "simplified-fraction" &&
      problem.formatConstraint !== "decimal" &&
      problem.formatConstraint !== "place-sum" &&
      problem.formatConstraint !== "evaluated-integer" &&
      problem.formatConstraint !== "evaluated-decimal");
  if (needsAlgebra) return "algebra";

  return "arithmetic";
}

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
      className="mt-5 flex min-w-0 max-w-full flex-wrap items-center gap-2 border-t border-[var(--hairline)] pt-4"
    >
      <p aria-live="polite" className="text-xs font-medium text-[var(--muted)]">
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
        className="min-h-10 min-w-0 w-full max-w-full flex-1 basis-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none sm:basis-64 sm:w-auto"
      />
      <button
        type="button"
        onClick={onSaveNote}
        className="inline-flex min-h-10 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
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

interface StudioMobileAction {
  id: string;
  label: string;
  icon: ReactNode;
  active?: boolean;
  onClick: () => void;
}

function StudioHud({
  progressPct,
  exitHref = "/today",
  exitLabel = "← Today",
  exitAria = "Today",
  timerBadge,
  desktopActions,
  mobileActions,
}: {
  progressPct: number;
  exitHref?: string;
  exitLabel?: string;
  exitAria?: string;
  timerBadge?: ReactNode;
  desktopActions?: ReactNode;
  mobileActions?: StudioMobileAction[];
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const clampedPct = Math.max(0, Math.min(100, Math.round(progressPct)));

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <div className="flex h-12 w-full min-w-0 flex-nowrap items-center justify-between gap-2.5 sm:gap-4">
      <Link
        href={exitHref}
        aria-label={exitAria}
        className="inline-flex min-h-10 shrink-0 items-center rounded-[var(--radius)] px-2 text-sm font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
      >
        <span className="sm:hidden" aria-hidden>
          ←
        </span>
        <span className="hidden sm:inline">{exitLabel}</span>
      </Link>

      <div className="mx-auto flex min-w-0 flex-1 max-w-md items-center gap-2.5">
        <div
          role="progressbar"
          aria-label="Session mastery progress"
          aria-valuenow={clampedPct}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-1.5 min-w-16 flex-1 overflow-hidden rounded-full bg-[var(--sunken)]"
        >
          <div
            className="h-full rounded-full bg-[var(--ok)] transition-[width] duration-300 ease-out"
            style={{ width: `${Math.max(clampedPct > 0 ? 6 : 0, clampedPct)}%` }}
          />
        </div>
        <span className="tabular shrink-0 font-mono text-xs text-[var(--muted)]">
          {clampedPct}%
        </span>
        {timerBadge}
      </div>

      <div className="flex shrink-0 items-center justify-end gap-1">
        {desktopActions ? (
          <div className="hidden shrink-0 flex-nowrap items-center gap-1 sm:flex">
            {desktopActions}
          </div>
        ) : null}

        {mobileActions && mobileActions.length > 0 ? (
          <div ref={menuRef} className="relative sm:hidden">
            <button
              type="button"
              aria-label="Session tools"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              className={
                menuOpen
                  ? "inline-flex min-h-10 min-w-10 items-center justify-center gap-1 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_40%,var(--hairline))] bg-[var(--accent-soft)] px-2.5 text-xs font-medium text-[var(--accent-text)]"
                  : "inline-flex min-h-10 min-w-10 items-center justify-center gap-1 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
              }
            >
              <MoreHorizontal className="h-4 w-4" aria-hidden />
              <span>Tools</span>
            </button>
            {menuOpen ? (
              <div
                role="menu"
                className="absolute right-0 top-full z-40 mt-1.5 w-44 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-1.5 shadow-[var(--sheet-shadow)]"
              >
                {mobileActions.map((action) => (
                  <button
                    key={action.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      action.onClick();
                    }}
                    className={
                      action.active
                        ? "flex min-h-10 w-full items-center gap-2 rounded-[var(--radius)] bg-[var(--accent-soft)] px-3 text-left text-xs font-medium text-[var(--accent-text)]"
                        : "flex min-h-10 w-full items-center gap-2 rounded-[var(--radius)] px-3 text-left text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-2)]"
                    }
                  >
                    {action.icon}
                    <span>{action.label}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function refreshedMemoryTitles(nodeIds: string[]): string[] {
  return nodeIds
    .map((id) => getNode(id)?.shortTitle)
    .filter((title): title is string => Boolean(title));
}

function refreshedMemoryLine(nodeIds: string[]): string | null {
  const titles = refreshedMemoryTitles(nodeIds);
  if (titles.length === 0) return null;
  return `Refreshed earlier memory: ${titles.join(", ")}.`;
}

function FireCreditNote({ nodeIds }: { nodeIds: string[] }) {
  const titles = refreshedMemoryTitles(nodeIds);
  const credit = formatFireCreditSummary(nodeIds.length);
  if (titles.length === 0 && !credit) return null;
  return (
    <div className="mt-5 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface-2)]/80 p-4">
      <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--muted)]">
        <Flame className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden />
        <span>FIRe memory refreshed</span>
      </div>
      {titles.length > 0 ? (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {titles.map((title) => (
            <span
              key={title}
              className="inline-flex items-center rounded-full border border-[color-mix(in_srgb,var(--accent)_25%,var(--hairline))] bg-[var(--accent-soft)] px-3 py-1 text-xs font-medium text-[var(--accent-text)]"
            >
              {title}
            </span>
          ))}
        </div>
      ) : null}
      {credit ? (
        <p className="mt-2.5 text-xs leading-relaxed text-[var(--ok)]">{credit}</p>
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
    <section
      className="mt-5 min-w-0 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface-2)]/70 p-4"
      aria-label="Mastery Exam Diagnostic Breakdown"
    >
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
        Topic Breakdown
      </p>
      <ul className="mt-3 space-y-2">
        {topics.map((topic) => (
          <li
            key={topic.nodeId}
            className="flex min-w-0 flex-col gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <p className="break-words text-sm font-semibold text-[var(--ink)]">{topic.title}</p>
              <p className="tabular mt-0.5 font-mono text-xs text-[var(--muted)]">
                {(topic.avgResponseMs / 1000).toFixed(1)}s · {topic.correct}/{topic.attempts}
              </p>
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span
                className={`font-mono text-[11px] uppercase tracking-[0.1em] ${QUIZ_BAND_CLASS[topic.band]}`}
              >
                {QUIZ_BAND_LABEL[topic.band]}
              </span>
              <Link
                href={topic.href}
                className="inline-flex min-h-10 items-center rounded-[var(--radius)] bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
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

  const activeSlipTarget =
    isSlips && slipTargets.length > 0
      ? slipTargets[questionIndex % slipTargets.length]
      : undefined;
  const activeNodeId: string | undefined = isSlips
    ? activeSlipTarget?.nodeId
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
      (isSlips ? activeSlipTarget?.problemPatternId : undefined) ??
      (opensForcedPattern ? FORCED_OPENER_PATTERN[activeNodeId] : undefined);
    return generateProblem(
      activeNodeId,
      drillProblemSeed(seedBase, activeNodeId, questionIndex),
      questionDifficulty,
      patternId,
    );
  }, [
    activeNodeId,
    activeSlipTarget?.problemPatternId,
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
  const keypadMode = keypadModeForProblem(activeNode?.tier, problem);
  const showPreview = shouldShowAnswerPreview(typed);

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
    (isSlips && slipTargets.length > 0 && sessionCorrect >= slipTargets.length) ||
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
      const isSingleNodeReview = isReview && !isInterleaved;
      const outcome = recordAttempt(state, activeNodeId, {
        correct,
        responseMs,
        kind: isQuiz ? "quiz" : isReview || isSlips ? "review" : "lesson",
        assisted,
        reviewWeight: isSingleNodeReview ? 1 / 3 : 1,
      });

      let persisted = outcome.state;
      if (!correct && rawInput.trim()) {
        const slip = diagnoseMistake(problem, rawInput);
        if (slip) {
          persisted = recordMistakeSlip(persisted, {
            patternId: slip.patternId,
            nodeId: activeNodeId,
            diagnosis: slip.diagnosis,
            problemPatternId: problem.patternId,
          });
        }
      } else if (correct && !assisted) {
        // Any clean unassisted solve on a node with an open slip counts toward clearing it.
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
    [activeNodeId, commitState, feedback, guideCursor, isInterleaved, isQuiz, isReview, isSlips, problem, state],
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
      <div className="min-h-dvh bg-[var(--bg)] px-4 py-10">
        <div className="mx-auto w-full min-w-0 max-w-xl rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)] sm:p-8">
          <p className="prep-meta">Interleaved Review</p>
          <h1 className="prep-display mt-2">Nothing is ready to mix yet</h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
            Interleaved review mixes mastered topics in one sitting. Continue on
            Today&rsquo;s Feed, and this queue will be here once a topic is mastered.
          </p>
          <Link
            href="/today"
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            <span>Back to Today</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
    );
  }

  if (isSlips && slipTargets.length === 0) {
    return (
      <div className="min-h-dvh bg-[var(--bg)] px-4 py-10">
        <div className="mx-auto w-full min-w-0 max-w-xl rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)] sm:p-8">
          <p className="prep-meta">Slip Repair</p>
          <h1 className="prep-display mt-2">No recurring slips to repair</h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
            Recurring slips show up here after a miss. Keep practicing, and this
            sprint will be ready when a pattern comes back.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/today"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span>Back to Today</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link
              href="/map"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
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
      <div className="min-h-dvh bg-[var(--bg)] px-4 py-10">
        <div className="mx-auto w-full min-w-0 max-w-xl rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)]">
          <h1 className="text-lg font-semibold text-[var(--ink)]">Topic not found</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            That concept ID doesn&rsquo;t exist in the curriculum graph.
          </p>
          <Link
            href="/map"
            className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--accent-text)] hover:underline"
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
    const learnMobileActions: StudioMobileAction[] = [
      {
        id: "scratchpad",
        label: scratchpadOpen ? "Hide Scratchpad" : "Scratchpad",
        icon: <PenTool className="h-3.5 w-3.5 shrink-0" aria-hidden />,
        active: scratchpadOpen,
        onClick: toggleScratchpad,
      },
    ];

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
            progressPct={masteryPct}
            desktopActions={
              <ScratchpadToggle pressed={scratchpadOpen} onClick={toggleScratchpad} />
            }
            mobileActions={learnMobileActions}
          />
        }
      >
        <section className="mx-auto w-full min-w-0 max-w-[660px] rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)] sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[var(--muted)]">
                Tier {node.tier} · Learn
              </p>
              <h1 className="atelier-serif mt-1 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
                {node.title}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setPhase("drill")}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span>Start Practice</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          </div>

          <div className="mt-5 min-w-0 space-y-3.5 border-t border-[var(--hairline)] pt-5">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
              Core Idea
            </p>
            <p className="text-[15px] leading-relaxed text-[var(--ink)]">
              <MathText text={node.idea} />
            </p>
            {node.calculusBridge ? (
              <div className="min-w-0 max-w-full overflow-x-auto rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/70 p-3.5">
                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--ochre)]">
                  Why Calculus needs this
                </p>
                <p className="mt-1 min-w-0 max-w-full text-sm leading-relaxed text-[var(--muted)]">
                  <MathText text={node.calculusBridge} />
                </p>
              </div>
            ) : null}
            {node.formula ? (
              <div className="min-w-0 max-w-full overflow-x-auto rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/50 px-4 py-3 text-center text-base text-[var(--ink)]">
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
            <h2 className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
              Worked Examples
            </h2>
            {node.workedExamples.map((ex, i) => (
              <WorkedExampleCard
                key={ex.title}
                example={ex}
                kicker={`Example ${i + 1} · ${ex.title}`}
                initialView="step"
              />
            ))}
          </div>

          <QuickCheck key={node.id} nodeId={node.id} />

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-5">
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href={`/mentor?topic=${encodeURIComponent(node.id)}`}
                className="inline-flex min-h-10 items-center text-xs font-medium text-[var(--muted)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--accent)]"
              >
                Ask AI Mentor
              </Link>
              {node.lessonSlug ? (
                <Link
                  href={`/learn/${node.lessonSlug}`}
                  className="inline-flex min-h-10 items-center gap-1.5 text-xs text-[var(--muted)] hover:text-[var(--ink)]"
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden />
                  <span>Prefer the paper-first desk sitting?</span>
                </Link>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => setPhase("drill")}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span>Start Practice</span>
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
    const interludeMobileActions: StudioMobileAction[] = [
      {
        id: "scratchpad",
        label: scratchpadOpen ? "Hide Scratchpad" : "Scratchpad",
        icon: <PenTool className="h-3.5 w-3.5 shrink-0" aria-hidden />,
        active: scratchpadOpen,
        onClick: toggleScratchpad,
      },
    ];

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
            progressPct={masteryPct}
            desktopActions={
              <ScratchpadToggle pressed={scratchpadOpen} onClick={toggleScratchpad} />
            }
            mobileActions={interludeMobileActions}
          />
        }
      >
        <section className="mx-auto w-full min-w-0 max-w-[660px] rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)] sm:p-8">
          {interludeStage === 2 ? (
            <>
              <p className="text-xs font-medium text-[var(--muted)]">Checkpoint · Worked Example</p>
              <h1 className="atelier-serif mt-1.5 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
                Worked Example 2
              </h1>
              <p className="mt-1 text-sm text-[var(--muted)]">{node.title}</p>
              <div className="mt-5 min-w-0">
                <WorkedExampleCard example={example} kicker={example.title} initialView="step" />
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
                Take one calm pass through this example. The next problems use the same move.
              </p>
            </>
          ) : (
            <>
              <p className="text-xs font-medium text-[var(--muted)]">Final Stretch · Key Takeaway</p>
              <h1 className="atelier-serif mt-1.5 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
                Key Takeaway
              </h1>
              <p className="mt-1 text-sm text-[var(--muted)]">{node.title}</p>
              <div className="mt-5 min-w-0 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface-2)]/70 p-4 sm:p-5">
                <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                  Idea
                </p>
                <p className="mt-1.5 text-base leading-relaxed text-[var(--ink)]">
                  <MathText text={node.idea} />
                </p>
                {node.formula ? (
                  <div className="mt-3 min-w-0 max-w-full overflow-x-auto border-t border-[var(--hairline)] pt-3">
                    <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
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
          <div className="mt-7 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              autoFocus
              onClick={handleContinueInterlude}
              className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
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
      <div className="min-h-dvh bg-[var(--bg)] px-4 py-10">
        <section className="mx-auto w-full min-w-0 max-w-[620px] rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-7 shadow-[var(--sheet-shadow)] sm:p-9">
          <div className="inline-flex items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--ok)_30%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_8%,var(--surface))] px-3 py-1 text-xs font-medium text-[var(--ok)]">
            <CheckCircle2 className="h-4 w-4" aria-hidden />
            <span>Slip Repair Complete</span>
          </div>
          <h1 className="atelier-serif mt-3 text-3xl font-normal tracking-tight text-[var(--ink)]">
            Slip repair complete
          </h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {remaining === 0 ? "No recurring slips left." : `${remaining} still open.`}
          </p>
          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-3.5 text-center">
              <div className="text-xs text-[var(--muted)]">XP Earned</div>
              <div className="tabular mt-1 font-mono text-xl font-semibold text-[var(--accent-text)]">
                +{sessionXp}
              </div>
            </div>
            <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-3.5 text-center">
              <div className="text-xs text-[var(--muted)]">Accuracy</div>
              <div className="tabular mt-1 font-mono text-xl font-semibold text-[var(--ink)]">
                {acc}%
              </div>
            </div>
            <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-3.5 text-center">
              <div className="text-xs text-[var(--muted)]">Problems</div>
              <div className="tabular mt-1 font-mono text-xl font-semibold text-[var(--ink)]">
                {sessionTotal}
              </div>
            </div>
          </div>
          <FireCreditNote nodeIds={fireSummary} />
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/today"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span>Back to Today</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link
              href="/map"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
            >
              <span>Knowledge Map</span>
            </Link>
            {remaining > 0 ? (
              <Link
                href="/session/slips"
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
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
    const nextSkill = !isQuiz && !isReview && unlocked.length > 0 ? unlocked[0] : null;
    const stillMastered = node ? state.mastery[node.id]?.status === "mastered" : true;
    const quizTopics = isQuiz ? aggregateQuizDiagnostics(quizOutcomes) : [];
    const nextDueReviews =
      isReview && !isInterleaved
        ? getDueReviewNodes(state).filter((d) => d.node.id !== node?.id)
        : [];
    const hasCustomPrimaryCta = isInterleaved || nextDueReviews.length > 0 || nextSkill !== null;

    return (
      <div className="min-h-dvh bg-[var(--bg)] px-4 py-10">
        <section className="mx-auto w-full min-w-0 max-w-[620px] rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-7 shadow-[var(--sheet-shadow)] sm:p-9">
          <div className="inline-flex items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--ok)_30%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_8%,var(--surface))] px-3 py-1 text-xs font-medium text-[var(--ok)]">
            <CheckCircle2 className="h-4 w-4" aria-hidden />
            <span>
              {isQuiz
                ? "Mastery Quiz Complete"
                : isInterleaved
                  ? "Interleaved Review Complete"
                  : isReview
                    ? "Spaced Review Complete"
                    : "Concept Mastered"}
            </span>
          </div>

          <h1 className="atelier-serif mt-3 text-3xl font-normal tracking-tight text-[var(--ink)] sm:text-[2.125rem]">
            {isQuiz ? "Mixed Check Done" : isInterleaved ? "Review queue updated" : node?.title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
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
            <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-4 text-center">
              <div className="text-xs text-[var(--muted)]">XP Earned</div>
              <div className="tabular mt-1 font-mono text-xl font-semibold text-[var(--accent-text)]">
                +{sessionXp}
              </div>
            </div>
            <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-4 text-center">
              <div className="text-xs text-[var(--muted)]">Accuracy</div>
              <div className="tabular mt-1 font-mono text-xl font-semibold text-[var(--ink)]">
                {acc}%
              </div>
            </div>
            <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-4 text-center">
              <div className="text-xs text-[var(--muted)]">Problems</div>
              <div className="tabular mt-1 font-mono text-xl font-semibold text-[var(--ink)]">
                {sessionTotal}
              </div>
            </div>
          </div>

          <FireCreditNote nodeIds={fireSummary} />
          <QuizDiagnosticBreakdown topics={quizTopics} />

          {!isQuiz && !isReview && unlocked.length > 0 ? (
            <div className="mt-5">
              <p className="text-xs font-medium text-[var(--muted)]">
                Unlocked Next
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {unlocked.map((d) => (
                  <Link
                    key={d.id}
                    href={`/session/${d.id}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-text)]"
                  >
                    <Sparkles className="h-3 w-3 text-[var(--accent)]" aria-hidden />
                    <span>{d.shortTitle}</span>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {isInterleaved ? (
              <Link
                href="/review"
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
              >
                <span>Back to Review</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            ) : nextDueReviews.length > 0 ? (
              <Link
                href={`/session/${nextDueReviews[0].node.id}?mode=review`}
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
              >
                <span>Next Review: {nextDueReviews[0].node.shortTitle}</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            ) : nextSkill ? (
              <Link
                href={`/session/${nextSkill.id}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
              >
                <span>Next: {nextSkill.shortTitle}</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            ) : (
              <Link
                href="/today"
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
              >
                <span>Back to Today</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            )}

            {hasCustomPrimaryCta ? (
              <Link
                href="/today"
                className="inline-flex min-h-11 items-center px-3 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
              >
                <span>Back to Today</span>
              </Link>
            ) : null}

            {isQuiz && sessionCorrect < sessionTotal ? (
              <Link
                href="/review"
                className="inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
              >
                <span>Review missed topics</span>
              </Link>
            ) : null}

            <Link
              href="/map"
              className="inline-flex min-h-11 items-center px-3 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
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

  const canViewExamples = !isQuiz && !isReview && Boolean(node) && !feedback;
  const canFlagProblem =
    Boolean(activeNodeId) && problem.id !== EMPTY_PROBLEM.id && !flaggedIds.has(problem.id);

  const drillMobileActions: StudioMobileAction[] = [
    {
      id: "scratchpad",
      label: scratchpadOpen ? "Hide Scratchpad" : "Scratchpad",
      icon: <PenTool className="h-3.5 w-3.5 shrink-0" aria-hidden />,
      active: scratchpadOpen,
      onClick: toggleScratchpad,
    },
    ...(canViewExamples
      ? [
          {
            id: "examples",
            label: "View Examples",
            icon: <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden />,
            onClick: () => {
              setScratchpadOpen(true);
              setWorkbenchTab("reference");
            },
          },
        ]
      : []),
    ...(canFlagProblem
      ? [
          {
            id: "flag",
            label: "Flag problem",
            icon: <Flag className="h-3.5 w-3.5 shrink-0" aria-hidden />,
            onClick: () => saveFlag(""),
          },
        ]
      : []),
  ];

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
          graphPreset={isQuiz ? undefined : problem.graphPreset}
          examMode={isQuiz}
        />
      }
      onClose={() => setScratchpadOpen(false)}
      header={
        <StudioHud
          progressPct={progressValue}
          timerBadge={
            isQuiz ? (
              <span
                role="timer"
                aria-label="Time remaining"
                className={
                  countdown.urgent || countdown.expired
                    ? "tabular inline-flex shrink-0 items-center gap-1 rounded-[var(--radius)] border border-[var(--warn)] bg-[var(--surface)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--warn)]"
                    : "tabular inline-flex shrink-0 items-center gap-1 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--ink)]"
                }
              >
                <Timer className="h-3 w-3" aria-hidden />
                {formatQuizCountdown(countdown.remainingMs)}
              </span>
            ) : undefined
          }
          desktopActions={
            <>
              {canViewExamples ? (
                <button
                  type="button"
                  onClick={() => {
                    setScratchpadOpen(true);
                    setWorkbenchTab("reference");
                  }}
                  aria-label="View Examples"
                  className="inline-flex min-h-9 shrink-0 items-center rounded-[var(--radius)] px-2.5 text-xs font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
                >
                  Examples
                </button>
              ) : null}
              <ScratchpadToggle pressed={scratchpadOpen} onClick={toggleScratchpad} />
              {canFlagProblem ? (
                <button
                  type="button"
                  onClick={() => saveFlag("")}
                  aria-label="Flag problem"
                  className="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-[var(--radius)] px-2 text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
                >
                  <Flag className="h-3.5 w-3.5 shrink-0" aria-hidden />
                </button>
              ) : null}
            </>
          }
          mobileActions={drillMobileActions}
        />
      }
    >
      {/* Centered Zero-Fog Problem Card */}
      <section className="mx-auto w-full min-w-0 max-w-[660px] rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)] sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h1 className="min-w-0 text-sm font-medium text-[var(--muted)]">
              {isSlips
                ? `Slip Repair · ${Math.min(
                    slipTargets.length,
                    sessionTotal + (feedback ? 0 : 1),
                  )} of ${slipTargets.length}`
                : isInterleaved
                  ? `${activeNode ? `${activeNode.title} · ${DOMAIN_LABELS[activeNode.domain]}` : "Interleaved Review"} · ${problemOrdinal}/${reviewNodes.length}`
                  : isQuiz
                    ? `${quizTier ? `Tier ${quizTier} Checkpoint` : "Mixed Quiz"} · ${Math.min(5, sessionTotal + (feedback ? 0 : 1))} of 5`
                    : isReview
                      ? `Review · ${activeNode?.title ?? ""}`
                      : activeNode?.title}
            </h1>
            <span className="shrink-0 rounded-full bg-[var(--surface-2)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--muted)]">
              {difficultyLabel(questionDifficulty)}
            </span>
          </div>

          {!feedback && !isQuiz ? (
            <div className="flex shrink-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setAnswerMode("type")}
                className={
                  answerMode === "type"
                    ? "inline-flex min-h-9 items-center rounded-[calc(var(--radius)-2px)] bg-[var(--surface)] px-3 font-medium text-[var(--ink)] shadow-2xs"
                    : "inline-flex min-h-9 items-center rounded-[calc(var(--radius)-2px)] px-3 text-[var(--muted)] hover:text-[var(--ink)]"
                }
              >
                Type
              </button>
              <button
                type="button"
                onClick={() => setAnswerMode("choice")}
                className={
                  answerMode === "choice"
                    ? "inline-flex min-h-9 items-center rounded-[calc(var(--radius)-2px)] bg-[var(--surface)] px-3 font-medium text-[var(--ink)] shadow-2xs"
                    : "inline-flex min-h-9 items-center rounded-[calc(var(--radius)-2px)] px-3 text-[var(--muted)] hover:text-[var(--ink)]"
                }
              >
                Choices
              </button>
            </div>
          ) : null}
        </div>

        <div className="mt-7 mb-7 min-w-0 max-w-full overflow-x-auto text-center text-2xl font-medium leading-snug tracking-tight text-[var(--ink)] sm:mt-9 sm:mb-8 sm:text-3xl">
          <MathText text={problem.prompt} />
        </div>

        {problem.diagram && (!feedback || feedback.correct) ? (
          <div className="mb-6">
            <LessonDiagram diagram={problem.diagram} />
          </div>
        ) : null}

        {showHint && !feedback && !isQuiz ? (
          <div className="mx-auto mb-5 max-w-md rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-3.5 text-sm text-[var(--muted)]">
            <span className="font-semibold text-[var(--ink)]">Hint: </span>
            <MathText text={problem.hint} />
          </div>
        ) : null}

        {guideCursor > 0 && !feedback && !isQuiz ? (
          <div className="mx-auto mb-5 min-w-0 max-w-md rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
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
                className="mt-2.5 inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-[var(--accent-text)] hover:underline"
              >
                <span>Reveal next step</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </button>
            ) : (
              <p className="mt-2.5 text-xs leading-relaxed text-[var(--muted)]">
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
              className="mx-auto w-full min-w-0 max-w-md space-y-3.5"
            >
              <div className="space-y-2">
                <input
                  ref={inputRef}
                  type="text"
                  autoFocus
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  placeholder="Type your answer"
                  aria-label="Answer input"
                  aria-describedby={formatCue ? "answer-format-cue" : undefined}
                  className="atelier-field min-h-12 w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/70 px-4 py-3 text-center font-mono text-lg text-[var(--ink)] transition-colors placeholder:text-[var(--muted)]/75 focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--accent)_22%,transparent)]"
                />
                {formatCue ? (
                  <p id="answer-format-cue" className="text-center font-mono text-[11px] text-[var(--muted)]">
                    {formatCue}
                  </p>
                ) : null}
              </div>

              {showPreview ? <AnswerPreview value={typed} /> : null}

              <MathKeypad
                onInsert={insertToken}
                onBackspace={backspaceToken}
                tier={activeNode?.tier}
                mode={keypadMode}
                pinned={functionsPinned}
                onPinnedChange={setFunctionsPinned}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                  {!isQuiz ? (
                    <button
                      type="button"
                      onClick={() => setShowHint((h) => !h)}
                      className="inline-flex min-h-10 items-center gap-1.5 px-1 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--accent-text)]"
                    >
                      <Lightbulb className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden />
                      <span>{showHint ? "Hide hint" : "Hint"}</span>
                    </button>
                  ) : null}
                  {!isQuiz && problem.steps.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setGuideCursor((n) => (n > 0 ? n : 1))}
                      className="inline-flex min-h-10 items-center gap-1.5 px-1 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--accent-text)]"
                    >
                      <span>Walk me through</span>
                    </button>
                  ) : null}
                </div>
                <button
                  type="submit"
                  disabled={!typed.trim()}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-fg)]"
                >
                  <span>Check</span>
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </form>
          ) : (
            <div className="mx-auto w-full max-w-lg space-y-4">
              <div className="grid gap-2.5 sm:grid-cols-2">
                {problem.choices.map((ch, idx) => (
                  <button
                    key={ch}
                    type="button"
                    aria-label={`Option ${idx + 1}: ${ch}`}
                    onClick={() => submitAnswer(ch)}
                    className="flex min-h-12 items-center gap-3 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/60 px-4 py-3 text-left text-base font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/50"
                  >
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--hairline)] bg-[var(--surface)] font-mono text-xs text-[var(--muted)]">
                      {idx + 1}
                    </span>
                    <span className="min-w-0">
                      <MathText text={formatChoiceToMath(ch)} />
                    </span>
                  </button>
                ))}
              </div>
              <div className="flex max-w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-1">
                <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                  {!isQuiz ? (
                    <button
                      type="button"
                      onClick={() => setShowHint((h) => !h)}
                      className="inline-flex min-h-10 min-w-0 items-center gap-1.5 px-1 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--accent-text)]"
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
                      className="inline-flex min-h-10 items-center gap-1.5 px-1 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--accent-text)]"
                    >
                      <span>Walk me through</span>
                    </button>
                  ) : null}
                </div>
                <span className="font-mono text-[11px] text-[var(--muted)]">Keys 1–4</span>
              </div>
            </div>
          )
        ) : (
          <div className="space-y-4">
            {answerMode === "choice" ? (
              <div className="mx-auto grid max-w-lg gap-2.5 sm:grid-cols-2">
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
                        "flex min-h-12 items-center gap-3 rounded-[var(--radius)] border px-4 py-3 text-left text-base font-medium",
                        isCorrectChoice
                          ? "border-[var(--ok)] bg-[color-mix(in_srgb,var(--ok)_6%,var(--surface))] text-[var(--ink)]"
                          : isPickedWrong
                            ? "border-[var(--ochre)] bg-[var(--surface-2)] text-[var(--ink)]"
                            : "border-[var(--hairline)] bg-[var(--surface-2)]/50 text-[var(--muted)]",
                      ].join(" ")}
                    >
                      <span
                        className={[
                          "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs",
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
                "rounded-[var(--radius-lg)] border p-5",
                feedback.correct
                  ? "border-[color-mix(in_srgb,var(--ok)_32%,var(--hairline))] bg-[color-mix(in_srgb,var(--ok)_5%,var(--surface))]"
                  : "border-[color-mix(in_srgb,var(--ochre)_35%,var(--hairline))] bg-[var(--surface-2)]",
              ].join(" ")}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold">
                  {feedback.correct ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-[var(--ok)]" aria-hidden />
                      <span className="text-[var(--ok)]">Correct</span>
                    </>
                  ) : (
                    <span className="text-[var(--ochre)]">
                      {feedback.timedOut
                        ? "Time's up — correct answer is "
                        : "Not quite — correct answer is "}
                      <MathText text={formatChoiceToMath(problem.answer)} />
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={[
                      "tabular rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium",
                      feedback.correct
                        ? "border-[color-mix(in_srgb,var(--ok)_35%,var(--hairline))] bg-[var(--surface)] text-[var(--ok)]"
                        : "border-[color-mix(in_srgb,var(--ochre)_35%,var(--hairline))] bg-[var(--surface)] text-[var(--ochre)]",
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
                  Solved with guided steps — try a fresh twin on your own to build mastery.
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
                <div className="mt-3">
                  <LessonDiagram diagram={problem.diagram} />
                </div>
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
                <p className="mt-3.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                  Step {Math.min(stepCursor, problem.steps.length)} of {problem.steps.length}
                </p>
              ) : null}

              <ol className="mt-2.5 space-y-1.5 border-l-2 border-[color-mix(in_srgb,var(--accent)_35%,var(--hairline))] pl-3.5 text-sm text-[var(--ink)]">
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
                  className="mt-2 inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-[var(--accent-text)] hover:underline"
                >
                  <span>Next step</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </button>
              ) : null}

              {!feedback.correct && stepCursor >= problem.steps.length ? (
                <p className="mt-2.5 text-xs text-[var(--muted)]">
                  That&rsquo;s the full solution. A fresh twin locks it in.
                </p>
              ) : null}
            </div>

            <div className="flex max-w-full flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-1">
              {!isQuiz && (!feedback.correct || feedback.assisted) ? (
                <button
                  type="button"
                  onClick={handleFreshTwin}
                  className={
                    feedback.correct && feedback.assisted
                      ? "inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
                      : "inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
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
                  className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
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
