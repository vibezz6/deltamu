"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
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

  const applyStepAnswer = useCallback((value: string) => {
    setTyped(value);
    setAnswerMode("type");
    if (answerMode === "type") {
      requestAnimationFrame(() => inputRef.current?.focus());
      return;
    }
    stepAnswerRef.current = value;
  }, [answerMode]);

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

    return (
      <div className="mx-auto w-full min-w-0 max-w-2xl space-y-6">
        <section
          aria-label="Placement result"
          className="os-frame min-w-0 max-w-full p-6 sm:p-8"
        >
          <p className="prep-meta">Placement Complete</p>
          <h1 className="atelier-serif prep-display mt-2">Your Knowledge Frontier is Ready</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Based on {summary.answeredCount} of {summary.maxQuestions} adaptive questions ({summary.correctCount} answered correctly), DeltaMu mapped what you already know and unlocked your starting topics.
          </p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Passed topics and prerequisite foundations below your first miss are credited as mastered; missed or skipped topics stay open for practice.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="min-w-0 border border-[var(--hairline)] bg-[var(--bg)] p-4">
              <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--ok)]" aria-hidden />
                <span className="min-w-0">Concepts Credited as Mastered</span>
              </div>
              <p className="tabular mt-1.5 font-mono text-2xl font-semibold text-[var(--ink)]">
                {summary.creditedCount} / {summary.totalNodes}
              </p>
            </div>

            <div className="min-w-0 border border-[var(--hairline)] bg-[var(--bg)] p-4">
              <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden />
                <span className="min-w-0">Frontier Topics Unlocked Next</span>
              </div>
              <p className="tabular mt-1.5 font-mono text-2xl font-semibold text-[var(--ink)]">
                {summary.frontier.length}
              </p>
            </div>
          </div>

          <div className="mt-6 min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
              Tier Breakdown
            </p>
            <ol className="mt-2.5 grid gap-2 sm:grid-cols-2">
              {summary.tiers.map((row) => (
                <li
                  key={row.tier}
                  className="min-w-0 border border-[var(--hairline)] bg-[var(--bg)] px-3 py-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="min-w-0 truncate">
                      Tier {row.tier} · {row.label}
                    </span>
                    <span className="tabular shrink-0 font-mono text-[var(--muted)]">
                      {row.creditedCount} / {row.totalCount}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden bg-[var(--hairline)]">
                    <div
                      className="h-full bg-[var(--ok)]"
                      style={{
                        width: `${row.totalCount > 0 ? Math.round((row.creditedCount / row.totalCount) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {summary.frontier.length > 0 ? (
            <div className="mt-6 min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
                Recommended Starting Topics
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {summary.frontier.slice(0, 8).map((item) => (
                  <Link
                    key={item.id}
                    href={`/session/${item.id}`}
                    className="inline-flex min-h-10 min-w-0 max-w-full items-center gap-1.5 border border-[var(--accent)]/40 bg-[var(--bg)] px-3 py-2 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)]"
                  >
                    <span className="shrink-0 font-mono text-[10px] text-[var(--muted)]">Tier {item.tier}</span>
                    <span className="min-w-0 truncate">{item.title}</span>
                    <ArrowRight className="h-3 w-3 shrink-0 text-[var(--accent)]" aria-hidden />
                  </Link>
                ))}
              </div>
              {summary.frontier.length > 8 ? (
                <p className="mt-2 text-xs text-[var(--muted)]">
                  +{summary.frontier.length - 8} more on Knowledge Map
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/today"
              className="inline-flex min-h-11 items-center gap-2 bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
            >
              <span>Go to Today&rsquo;s Feed</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link
              href="/map"
              className="inline-flex min-h-11 items-center gap-2 border border-[var(--hairline)] bg-[var(--bg)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] hover:border-[var(--accent)]"
            >
              <span>Inspect Knowledge Map</span>
            </Link>
            <button
              type="button"
              onClick={restartDiagnostic}
              className="inline-flex min-h-10 items-center gap-1.5 px-3 text-xs text-[var(--muted)] hover:text-[var(--ink)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              <span>Retake</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  const stepNum = engine.records.length + 1;
  const pct = Math.round(((stepNum - 1) / DIAGNOSTIC_MAX_QUESTIONS) * 100);
  const canSubmit = typed.trim().length > 0;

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
        />
      }
      header={
        <div className="w-full min-w-0 border border-[var(--hairline)] bg-[var(--surface)]">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
            <div className="min-w-0">
              <p className="prep-meta">Adaptive Placement Diagnostic</p>
              <h1 className="atelier-serif mt-0.5 text-2xl font-normal leading-tight tracking-tight text-[var(--ink)] sm:text-3xl">
                Find your starting level
              </h1>
            </div>
            <div className="ml-auto flex min-w-0 flex-wrap items-center gap-2.5">
              <ScratchpadToggle pressed={scratchpadOpen} onClick={toggleScratchpad} />
              <span className="tabular inline-flex min-h-10 items-center gap-1.5 border border-[var(--hairline)] bg-[var(--surface-2)] px-3 py-1.5 font-mono text-xs text-[var(--muted)]">
                <Compass className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden />
                <span>
                  Question {stepNum} of {DIAGNOSTIC_MAX_QUESTIONS}
                </span>
              </span>
            </div>
          </div>

          <div className="h-1 w-full overflow-hidden bg-[var(--hairline)]">
            <div
              className="h-full bg-[var(--accent)] transition-all"
              style={{ width: `${Math.max(6, pct)}%` }}
            />
          </div>
        </div>
      }
    >
      {problem && currentNode ? (
        <section className="min-w-0 border border-[var(--hairline)] bg-[var(--surface)] p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
              Tier {currentNode.tier} · {DOMAIN_LABELS[currentNode.domain]} · {currentNode.shortTitle}
            </span>
            <div className="flex border border-[var(--hairline)] bg-[var(--surface-2)] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setAnswerMode("type")}
                className={
                  answerMode === "type"
                    ? "inline-flex min-h-10 min-w-10 items-center justify-center border border-[var(--hairline)] bg-[var(--surface)] px-3 font-medium text-[var(--ink)]"
                    : "inline-flex min-h-10 min-w-10 items-center justify-center border border-transparent px-3 text-[var(--muted)] hover:text-[var(--ink)]"
                }
              >
                Type
              </button>
              <button
                type="button"
                onClick={() => setAnswerMode("choice")}
                className={
                  answerMode === "choice"
                    ? "inline-flex min-h-10 min-w-10 items-center justify-center border border-[var(--hairline)] bg-[var(--surface)] px-3 font-medium text-[var(--ink)]"
                    : "inline-flex min-h-10 min-w-10 items-center justify-center border border-transparent px-3 text-[var(--muted)] hover:text-[var(--ink)]"
                }
              >
                Choices
              </button>
            </div>
          </div>

          <div className="mt-5 text-lg font-normal leading-relaxed text-[var(--ink)] sm:text-xl">
            <MathText text={problem.prompt} />
          </div>

          {answerMode === "type" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (typed.trim()) handleStep({});
              }}
              className="mt-6 min-w-0 space-y-3"
            >
              <div className="border border-[var(--hairline)] bg-[var(--surface-2)] focus-within:border-[var(--accent)]">
                <input
                  ref={inputRef}
                  type="text"
                  autoFocus
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  placeholder="Type your answer"
                  aria-label="Your answer"
                  aria-describedby={formatCue ? "answer-format-cue" : undefined}
                  className="atelier-field min-h-11 w-full border-0 bg-transparent px-4 py-3 font-mono text-base text-[var(--ink)] outline-none placeholder:text-[var(--muted)]"
                />
              </div>
              {formatCue ? (
                <p id="answer-format-cue" className="font-mono text-[11px] text-[var(--muted)]">
                  {formatCue}
                </p>
              ) : null}

              <AnswerPreview value={typed} />

              <MathKeypad
                onInsert={insertToken}
                onBackspace={backspaceToken}
                tier={currentNode?.tier}
                pinned={functionsPinned}
                onPinnedChange={setFunctionsPinned}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-4">
                <button
                  type="button"
                  onClick={() => handleStep({ skipped: true })}
                  className="inline-flex min-h-11 items-center gap-1.5 border border-[var(--hairline)] bg-[var(--bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--muted)] hover:border-[var(--ink)]/40 hover:text-[var(--ink)]"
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
                      ? "inline-flex min-h-11 items-center gap-2 border border-[var(--accent)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                      : "inline-flex min-h-11 items-center gap-2 border border-[var(--hairline)] bg-[var(--surface)] px-5 py-2.5 text-sm font-medium text-[var(--muted)] disabled:cursor-not-allowed"
                  }
                >
                  <span>Submit</span>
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
                    onClick={() => handleStep({ overrideValue: ch })}
                    className="flex min-h-11 items-center gap-3 border border-[var(--hairline)] bg-[var(--bg)] px-4 py-3 text-left text-base font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
                  >
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center border border-[var(--hairline)] bg-[var(--surface)] font-mono text-xs text-[var(--muted)]">
                      {idx + 1}
                    </span>
                    <span className="min-w-0">
                      <MathText text={formatChoiceToMath(ch)} />
                    </span>
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleStep({ skipped: true })}
                  className="inline-flex min-h-11 items-center gap-1.5 border border-[var(--hairline)] bg-[var(--bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--muted)] hover:border-[var(--ink)]/40 hover:text-[var(--ink)]"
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
            Don&rsquo;t guess if you aren&rsquo;t sure — clicking &ldquo;I haven&rsquo;t learned this yet&rdquo; keeps your placement accurate.
          </p>
        </section>
      ) : null}
    </WorkbenchLayout>
  );
}
