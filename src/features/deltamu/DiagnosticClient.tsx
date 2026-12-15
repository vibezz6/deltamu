"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { checkMathAnswer } from "./answerCheck";
import {
  advanceDiagnostic,
  applyDiagnosticToState,
  createDiagnosticSession,
  DIAGNOSTIC_MAX_QUESTIONS,
  pickNextDiagnosticNodeId,
  summarizePlacement,
  type DiagnosticEngineState,
} from "./diagnostic";
import { generateProblem } from "./generators";
import { DOMAIN_LABELS, getNode } from "./graph";
import { AnswerPreview } from "./AnswerPreview";
import { describeExpectedFormat } from "./answerFormat";
import { applyInputFieldEdit, deleteBeforeCursor, insertIntoField } from "./fieldEdit";
import { formatChoiceToMath } from "./MathFormat";
import { MathKeypad } from "./MathKeypad";
import { MathWorkbench, ScratchpadToggle, WorkbenchLayout } from "./MathWorkbench";
import type { DiagnosticResult } from "./types";
import { isTextEntryTarget, type SessionKeyTarget } from "./sessionKeys";
import { useDeltaMuState } from "./useDeltaMuState";
import { useWorkbenchPrefs } from "./workbenchPrefs";

function hasMathSyntax(input: string): boolean {
  return /[\\^/_*+()=<>√π]|sqrt|pi/i.test(input);
}

function diagnosticKeyTarget(target: EventTarget | null): SessionKeyTarget | null {
  if (!(target instanceof HTMLElement)) return null;
  if (target instanceof HTMLInputElement) {
    return {
      tagName: target.tagName,
      inputType: target.type,
      isContentEditable: target.isContentEditable,
    };
  }
  return {
    tagName: target.tagName,
    isContentEditable: target.isContentEditable,
  };
}

export function DiagnosticClient() {
  const { state, commitState } = useDeltaMuState();
  const {
    open: scratchpadOpen,
    paper: scratchpadPaper,
    tab: workbenchTab,
    setPaper: setScratchpadPaper,
    setTab: setWorkbenchTab,
    toggleOpen: toggleScratchpad,
  } = useWorkbenchPrefs();
  const [engine, setEngine] = useState<DiagnosticEngineState>(() =>
    createDiagnosticSession(),
  );
  const [seedNonce, setSeedNonce] = useState(1);
  const [answerMode, setAnswerMode] = useState<"type" | "choice">("type");
  const [functionsPinned, setFunctionsPinned] = useState<boolean | null>(null);
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<DiagnosticResult | null>(null);
  const questionStartRef = useRef<number>(Date.now());
  const lastSubmitAtRef = useRef<number>(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const stepAnswerRef = useRef<string | null>(null);

  const currentNodeId = useMemo(
    () => (result ? null : pickNextDiagnosticNodeId(engine)),
    [engine, result],
  );

  const problem = useMemo(() => {
    if (!currentNodeId) return null;
    return generateProblem(
      currentNodeId,
      (engine.records.length + 1) * 9973 + seedNonce * 131,
    );
  }, [currentNodeId, engine.records.length, seedNonce]);

  const currentNode = currentNodeId ? getNode(currentNodeId) : undefined;
  const formatCue = problem ? describeExpectedFormat(problem) : null;

  const applyStepAnswer = useCallback(
    (value: string) => {
      setTyped(value);
      setAnswerMode("type");
      if (answerMode === "type") {
        requestAnimationFrame(() => inputRef.current?.focus());
        return;
      }
      stepAnswerRef.current = value;
    },
    [answerMode],
  );

  useEffect(() => {
    const carried = stepAnswerRef.current;
    stepAnswerRef.current = null;
    if (carried !== null) {
      setTyped(carried);
      requestAnimationFrame(() => inputRef.current?.focus());
      return;
    }
    questionStartRef.current = Date.now();
    setTyped("");
    if (answerMode === "type") {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [answerMode, currentNodeId, engine.records.length]);

  const handleStep = useCallback(
    (opts: { skipped?: boolean; overrideValue?: string }) => {
      if (!currentNodeId || !problem) return;
      const nowMs = Date.now();
      if (nowMs - lastSubmitAtRef.current < 250) return;
      lastSubmitAtRef.current = nowMs;
      const responseMs = Math.max(500, nowMs - questionStartRef.current);
      const val = opts.overrideValue ?? typed;
      const correct = opts.skipped
        ? false
        : checkMathAnswer(
            val,
            problem.answer,
            problem.acceptableAnswers,
            problem.formatConstraint,
          );

      const nextEngine = advanceDiagnostic(engine, currentNodeId, {
        correct,
        skipped: opts.skipped,
        responseMs,
      });
      setEngine(nextEngine);

      if (nextEngine.done || !pickNextDiagnosticNodeId(nextEngine)) {
        const applied = applyDiagnosticToState(state, nextEngine.records);
        commitState(applied.state);
        setResult(applied.result);
      }
    },
    [commitState, currentNodeId, engine, problem, state, typed],
  );

  useEffect(() => {
    if (result || answerMode !== "choice" || !problem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.repeat || e.isComposing) return;
      if (e.target instanceof Element && e.target.closest("[data-workbench]")) return;
      if (isTextEntryTarget(diagnosticKeyTarget(e.target))) return;
      if (["1", "2", "3", "4"].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const ch = problem.choices[idx];
        if (ch !== undefined) {
          e.preventDefault();
          handleStep({ overrideValue: ch });
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [answerMode, handleStep, problem, result]);

  const insertToken = (token: string, cursorOffset?: number) => {
    applyInputFieldEdit(inputRef.current, typed, setTyped, (value, start, end) =>
      insertIntoField(value, start, end, token, cursorOffset),
    );
  };

  const backspaceToken = () => {
    applyInputFieldEdit(inputRef.current, typed, setTyped, deleteBeforeCursor);
  };

  const restartDiagnostic = () => {
    setEngine(createDiagnosticSession());
    setSeedNonce((n) => n + 1);
    setResult(null);
    setTyped("");
  };

  if (result) {
    const summary = summarizePlacement(result);
    const firstLesson = summary.frontier[0] ?? null;
    const startingTier = firstLesson?.tier ?? 1;
    const startingTierRow =
      summary.tiers.find((row) => row.tier === startingTier) ?? summary.tiers[0];
    const reachedTiers = summary.tiers.filter((row) => row.creditedCount > 0);
    const higherUnreachedCount = summary.tiers.filter(
      (row) => row.creditedCount === 0 && row.tier > startingTier,
    ).length;

    return (
      <div className="atelier-canvas flex min-h-dvh w-full min-w-0 flex-col">
        <header className="sticky top-0 z-30 border-b border-[var(--hairline)] bg-[color-mix(in_srgb,var(--surface)_94%,transparent)] backdrop-blur-sm">
          <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
            <Link
              href="/today"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius)] px-2 text-sm text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden />
              <span>Today</span>
            </Link>
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
              Placement Complete
            </span>
            <button
              type="button"
              onClick={restartDiagnostic}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius)] px-2 text-xs text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              <span>Retake</span>
            </button>
          </div>
        </header>

        <div className="mx-auto flex w-full min-w-0 max-w-2xl flex-1 items-center px-4 py-8 sm:px-6 sm:py-12">
          <section
            aria-label="Placement result"
            className="w-full min-w-0 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)] sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-medium text-[var(--accent-text)]">
                <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>Frontier Unlocked</span>
              </span>
              <span className="tabular font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
                {summary.answeredCount} of {summary.maxQuestions} checked
              </span>
            </div>

            <h1 className="atelier-serif prep-display mt-4">
              Your Knowledge Frontier is Ready
            </h1>

            <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
              {summary.creditedCount > 0
                ? `You're credited with ${summary.creditedCount} mastered ${summary.creditedCount === 1 ? "foundation" : "foundations"} so you can skip the review and begin right at your growing edge.`
                : "We've set a clear, pressure-free starting point at Tier 1 so every new concept builds smoothly from the ground up."}
            </p>

            {/* Two encouraging summary tiles */}
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="min-w-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-4">
                <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--ok)]" aria-hidden />
                  <span className="min-w-0">Mastered Foundations</span>
                </div>
                <p className="tabular mt-1.5 font-mono text-2xl font-semibold text-[var(--ink)]">
                  {summary.creditedCount > 0
                    ? `${summary.creditedCount} / ${summary.totalNodes}`
                    : "Fresh start"}
                </p>
                {summary.creditedCount === 0 ? (
                  <p className="mt-0.5 text-xs text-[var(--muted)]">
                    Every mastery step counts from here
                  </p>
                ) : null}
              </div>

              <div className="min-w-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-4">
                <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                  <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden />
                  <span className="min-w-0">Starting Frontier Tier</span>
                </div>
                <p className="mt-1.5 text-base font-semibold text-[var(--ink)]">
                  Tier {startingTier}
                  {startingTierRow ? ` · ${startingTierRow.label}` : ""}
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  {summary.frontier.length}{" "}
                  {summary.frontier.length === 1 ? "topic" : "topics"} ready to learn
                </p>
              </div>
            </div>

            {/* Highlighted Next Lesson */}
            {firstLesson ? (
              <div className="mt-5 rounded-[var(--radius)] border border-[var(--accent)]/35 bg-[var(--accent-soft)]/55 p-4 sm:p-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                  Next Lesson · Tier {firstLesson.tier}
                </p>
                <p className="mt-1 text-lg font-semibold text-[var(--ink)]">
                  {firstLesson.title}
                </p>

                {summary.frontier.length > 1 ? (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-xs text-[var(--muted)]">Also unlocked:</span>
                    {summary.frontier.slice(1, 5).map((item) => (
                      <Link
                        key={item.id}
                        href={`/session/${item.id}`}
                        className="inline-flex min-h-8 max-w-full items-center gap-1 rounded-full border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
                      >
                        <span className="truncate">{item.title}</span>
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* Only celebrate reached tiers with credit; collapse unreached future tiers into ONE calm line */}
            {reachedTiers.length > 0 ? (
              <div className="mt-5 min-w-0">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
                  Credited Foundations
                </p>
                <ol className="mt-2 grid gap-2 sm:grid-cols-2">
                  {reachedTiers.map((row) => (
                    <li
                      key={row.tier}
                      className="min-w-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3 py-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="min-w-0 truncate text-[var(--ink)]">
                          Tier {row.tier} · {row.label}
                        </span>
                        <span className="tabular shrink-0 font-mono text-[var(--ok)]">
                          {row.creditedCount} / {row.totalCount}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--hairline)]">
                        <div
                          className="h-full rounded-full bg-[var(--ok)]"
                          style={{
                            width: `${row.totalCount > 0 ? Math.round((row.creditedCount / row.totalCount) * 100) : 0}%`,
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}

            {higherUnreachedCount > 0 ? (
              <p className="mt-5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3.5 py-2.5 text-xs text-[var(--muted)]">
                {higherUnreachedCount} higher {higherUnreachedCount === 1 ? "tier" : "tiers"}{" "}
                waiting ahead — unlock as you go.
              </p>
            ) : null}

            {/* One clear primary pink CTA + calm secondary links */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              {firstLesson ? (
                <Link
                  href={`/session/${firstLesson.id}`}
                  className="inline-flex min-h-12 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)]"
                >
                  <span>Start First Lesson</span>
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              ) : (
                <Link
                  href="/today"
                  className="inline-flex min-h-12 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)]"
                >
                  <span>Go to Today</span>
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              )}

              {firstLesson ? (
                <Link
                  href="/today"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
                >
                  <span>Go to Today</span>
                </Link>
              ) : null}

              <Link
                href="/map"
                className="inline-flex min-h-10 items-center px-2.5 text-xs font-medium text-[var(--muted)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--accent)]"
              >
                Explore Map
              </Link>
            </div>
          </section>
        </div>
      </div>
    );
  }

  const stepNum = engine.records.length + 1;
  const pct = Math.round(((stepNum - 1) / DIAGNOSTIC_MAX_QUESTIONS) * 100);
  const canSubmit = typed.trim().length > 0;
  const showPreview = hasMathSyntax(typed);

  return (
    <WorkbenchLayout
      open={scratchpadOpen}
      spacing="space-y-6"
      workbench={
        <MathWorkbench
          paper={scratchpadPaper}
          onPaperChange={setScratchpadPaper}
          problemKey={problem?.id ?? "diagnostic"}
          tab={workbenchTab}
          onTabChange={setWorkbenchTab}
          onUseAnswer={applyStepAnswer}
          examMode
        />
      }
      header={
        <div className="mx-auto flex w-full min-w-0 max-w-4xl items-center justify-between gap-3 py-1 sm:gap-5">
          <Link
            href="/today"
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-[var(--radius)] px-2 text-sm text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            <span>Exit</span>
          </Link>

          <div
            className="flex min-w-0 flex-1 items-center gap-3"
            aria-label={`Question ${stepNum} of ${DIAGNOSTIC_MAX_QUESTIONS}`}
          >
            <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[var(--hairline)]">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                style={{ width: `${Math.max(8, pct)}%` }}
              />
            </div>
            <span className="tabular shrink-0 font-mono text-xs font-medium text-[var(--muted)]">
              Q{stepNum} of {DIAGNOSTIC_MAX_QUESTIONS}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden text-xs text-[var(--muted)] sm:inline">Skip anytime</span>
            <ScratchpadToggle pressed={scratchpadOpen} onClick={toggleScratchpad} />
          </div>
        </div>
      }
    >
      {problem && currentNode ? (
        <div className="mx-auto w-full min-w-0 max-w-2xl py-2 sm:py-6">
          <section className="min-w-0 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)] sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
                Tier {currentNode.tier} · {DOMAIN_LABELS[currentNode.domain]} ·{" "}
                {currentNode.shortTitle}
              </span>
              <div className="flex rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setAnswerMode("type")}
                  className={
                    answerMode === "type"
                      ? "inline-flex min-h-9 min-w-10 items-center justify-center rounded-[calc(var(--radius)-2px)] border border-[var(--hairline)] bg-[var(--surface)] px-3 font-medium text-[var(--ink)] shadow-xs"
                      : "inline-flex min-h-9 min-w-10 items-center justify-center rounded-[calc(var(--radius)-2px)] border border-transparent px-3 text-[var(--muted)] hover:text-[var(--ink)]"
                  }
                >
                  Type
                </button>
                <button
                  type="button"
                  onClick={() => setAnswerMode("choice")}
                  className={
                    answerMode === "choice"
                      ? "inline-flex min-h-9 min-w-10 items-center justify-center rounded-[calc(var(--radius)-2px)] border border-[var(--hairline)] bg-[var(--surface)] px-3 font-medium text-[var(--ink)] shadow-xs"
                      : "inline-flex min-h-9 min-w-10 items-center justify-center rounded-[calc(var(--radius)-2px)] border border-transparent px-3 text-[var(--muted)] hover:text-[var(--ink)]"
                  }
                >
                  Choices
                </button>
              </div>
            </div>

            <div className="mt-7 text-xl font-normal leading-relaxed text-[var(--ink)] sm:text-2xl">
              <MathText text={problem.prompt} />
            </div>

            {answerMode === "type" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (typed.trim()) handleStep({});
                }}
                className="mt-7 min-w-0 space-y-3.5"
              >
                <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] transition-colors focus-within:border-[var(--accent)] focus-within:bg-[var(--surface)]">
                  <input
                    ref={inputRef}
                    type="text"
                    autoFocus
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    placeholder="Type your answer"
                    aria-label="Your answer"
                    aria-describedby={formatCue ? "answer-format-cue" : undefined}
                    className="atelier-field min-h-12 w-full border-0 bg-transparent px-4 py-3 font-mono text-base text-[var(--ink)] outline-none placeholder:text-[var(--muted)]"
                  />
                </div>
                {formatCue ? (
                  <p id="answer-format-cue" className="font-mono text-[11px] text-[var(--muted)]">
                    {formatCue}
                  </p>
                ) : null}

                {showPreview ? <AnswerPreview value={typed} /> : null}

                <MathKeypad
                  onInsert={insertToken}
                  onBackspace={backspaceToken}
                  tier={currentNode?.tier}
                  pinned={functionsPinned}
                  onPinnedChange={setFunctionsPinned}
                />

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-5">
                  <button
                    type="button"
                    onClick={() => handleStep({ skipped: true })}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)]/50 hover:text-[var(--ink)]"
                  >
                    <HelpCircle className="h-3.5 w-3.5" aria-hidden />
                    <span>I haven&rsquo;t learned this yet</span>
                  </button>
                  <button
                    type="submit"
                    disabled={!canSubmit}
                    data-can-submit={canSubmit ? "true" : "false"}
                    style={{ transition: "none" }}
                    className={
                      canSubmit
                        ? "inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                        : "inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--disabled-bg)] px-6 py-2.5 text-sm font-medium text-[var(--disabled-fg)] disabled:cursor-not-allowed"
                    }
                  >
                    <span>Submit</span>
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-7 space-y-4">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {problem.choices.map((ch, idx) => (
                    <button
                      key={ch}
                      type="button"
                      aria-label={`Option ${idx + 1}: ${ch}`}
                      onClick={() => handleStep({ overrideValue: ch })}
                      className="flex min-h-12 items-center gap-3 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-4 py-3 text-left text-base font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--surface)]"
                    >
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[calc(var(--radius)-2px)] border border-[var(--hairline)] bg-[var(--surface)] font-mono text-xs text-[var(--muted)]">
                        {idx + 1}
                      </span>
                      <span className="min-w-0">
                        <MathText text={formatChoiceToMath(ch)} />
                      </span>
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] pt-4">
                  <button
                    type="button"
                    onClick={() => handleStep({ skipped: true })}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)]/50 hover:text-[var(--ink)]"
                  >
                    <HelpCircle className="h-3.5 w-3.5" aria-hidden />
                    <span>I haven&rsquo;t learned this yet</span>
                  </button>
                  <span className="font-mono text-[11px] text-[var(--muted)]">
                    Keys 1–4 to pick
                  </span>
                </div>
              </div>
            )}

            <p className="mt-5 text-xs text-[var(--muted)]">
              Don&rsquo;t guess if you aren&rsquo;t sure — clicking &ldquo;I haven&rsquo;t learned
              this yet&rdquo; keeps your placement accurate.
            </p>
          </section>
        </div>
      ) : null}
    </WorkbenchLayout>
  );
}
