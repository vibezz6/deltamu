"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import {
  CALIBRATION_QUESTIONS,
  CALIBRATION_QUESTION_COUNT,
  topicTitle,
} from "@/lib/calibration/questions";
import {
  computeCalibration,
  type CalibrationResponse,
  type CalibrationResult,
} from "@/lib/calibration/result";
import { persistCalibrationAction } from "./actions";

type Phase = "intro" | "question" | "result";

/**
 * CalibrationRunner — the whole low-stakes "find your starting line" shell.
 *
 * Three calm screens, all client-side so the flow renders and computes a
 * recommendation end-to-end even with no Supabase project connected:
 *
 *   1. intro    — sets expectations: this is NOT a test or a grade; skip
 *                 anything you're unsure of.
 *   2. question — one question at a time, choices as selectable cards, a quiet
 *                 "Question N of M" label, Skip + Next. No timer, no score, no
 *                 right/wrong reveal.
 *   3. result   — an encouraging recommendation: a starting topic, a positive
 *                 strengths / build-on summary, and onward links.
 *
 * On completion it fires {@link persistCalibrationAction}, which silently
 * no-ops unless Supabase is configured AND there's a signed-in owner — so the
 * offline/unconfigured flow always finishes locally.
 */
export function CalibrationRunner() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [responses, setResponses] = useState<CalibrationResponse[]>([]);
  const [result, setResult] = useState<CalibrationResult | null>(null);
  const persistedRef = useRef(false);

  const question = CALIBRATION_QUESTIONS[index];

  const finish = useCallback((finalResponses: CalibrationResponse[]) => {
    const computed = computeCalibration(finalResponses);
    setResult(computed);
    setPhase("result");

    // Fire-and-forget owner persistence; never blocks or breaks the flow.
    if (!persistedRef.current) {
      persistedRef.current = true;
      void persistCalibrationAction({
        result: computed,
        responses: finalResponses.map((r) => ({
          questionId: r.questionId,
          topicSlug: r.topicSlug,
          selectedIndex: r.selectedIndex,
          correct: r.correct,
        })),
      }).catch(() => {
        /* swallowed — local flow already completed */
      });
    }
  }, []);

  const advance = useCallback(
    (selectedIndex: number | null) => {
      const response: CalibrationResponse = {
        questionId: question.id,
        topicSlug: question.topicSlug,
        selectedIndex,
        correct: selectedIndex === question.answerIndex,
      };
      const next = [...responses, response];
      setResponses(next);
      setSelected(null);

      if (index + 1 >= CALIBRATION_QUESTION_COUNT) {
        finish(next);
      } else {
        setIndex(index + 1);
      }
    },
    [question, responses, index, finish],
  );

  if (phase === "intro") {
    return <Intro onBegin={() => setPhase("question")} />;
  }

  if (phase === "result" && result) {
    return <ResultView result={result} />;
  }

  return (
    <QuestionView
      key={question.id}
      number={index + 1}
      total={CALIBRATION_QUESTION_COUNT}
      prompt={question.prompt}
      choices={question.choices}
      selected={selected}
      onSelect={setSelected}
      onSkip={() => advance(null)}
      onNext={() => advance(selected)}
    />
  );
}

/* ------------------------------------------------------------------ intro -- */

function Intro({ onBegin }: { onBegin: () => void }) {
  return (
    <div className="mx-auto max-w-lg">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
        Calibration · about 5 minutes
      </p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[var(--ink)]">
        Let’s find your starting line
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
        A few calm questions to point you at a good place to begin. This isn’t a
        test and there’s no grade — nothing here is graded or counted against
        you.
      </p>

      <Card density="roomy" className="mt-8 space-y-4">
        <ul className="space-y-3 text-sm leading-relaxed text-[var(--ink)]">
          {[
            "No timer, no pressure — take as long as you like.",
            "Skip anything you’re unsure about. Skipping never counts against you.",
            "We only use this to suggest where to start. You can change it anytime.",
          ].map((line) => (
            <li key={line} className="flex gap-3">
              <span
                aria-hidden
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
              />
              <span>{line}</span>
            </li>
          ))}
        </ul>

        <div className="border-t border-[var(--hairline)] pt-5">
          <Button className="w-full" onClick={onBegin}>
            Begin
          </Button>
        </div>
      </Card>

      <p className="mt-6 text-center">
        <Link
          href="/learn"
          className="text-sm text-[var(--muted)] underline-offset-4 hover:text-[var(--ink)] hover:underline"
        >
          I’d rather just browse the topics
        </Link>
      </p>
    </div>
  );
}

/* --------------------------------------------------------------- question -- */

function QuestionView({
  number,
  total,
  prompt,
  choices,
  selected,
  onSelect,
  onSkip,
  onNext,
}: {
  number: number;
  total: number;
  prompt: string;
  choices: string[];
  selected: number | null;
  onSelect: (index: number) => void;
  onSkip: () => void;
  onNext: () => void;
}) {
  const progress = Math.round((number / total) * 100);

  return (
    <div className="mx-auto max-w-lg">
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
          Question {number} of {total}
        </p>
        <span className="tabular font-mono text-[11px] uppercase tracking-wide text-[var(--muted)]">
          Find your starting line
        </span>
      </div>

      {/* Quiet progress rail — orientation only, never a "score". */}
      <div
        className="mt-3 h-px w-full bg-[var(--hairline)]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={number}
        aria-label={`Question ${number} of ${total}`}
      >
        <div
          className="h-px bg-[var(--accent)] transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      <h1 className="mt-6 text-xl font-semibold leading-snug tracking-tight text-[var(--ink)]">
        {prompt}
      </h1>

      <fieldset className="mt-6 space-y-3">
        <legend className="sr-only">{prompt}</legend>
        {choices.map((choice, choiceIndex) => {
          const isSelected = selected === choiceIndex;
          return (
            <label
              key={choiceIndex}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-[var(--radius-lg)] border px-4 py-3.5 text-sm transition-colors",
                isSelected
                  ? "border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_8%,transparent)] text-[var(--ink)]"
                  : "border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)]",
              )}
            >
              <input
                type="radio"
                name="calibration-choice"
                value={choiceIndex}
                checked={isSelected}
                onChange={() => onSelect(choiceIndex)}
                className="h-4 w-4 shrink-0 accent-[var(--accent)]"
              />
              <span>{choice}</span>
            </label>
          );
        })}
      </fieldset>

      <div className="mt-8 flex items-center justify-between gap-3">
        <Button variant="ghost" onClick={onSkip}>
          Not sure — skip
        </Button>
        <Button onClick={onNext} disabled={selected === null}>
          {number >= total ? "See where I land" : "Next"}
        </Button>
      </div>

      <p className="mt-4 text-center text-xs leading-relaxed text-[var(--muted)]">
        No grade and no judging — we’re just getting your bearings.
      </p>
    </div>
  );
}

/* ----------------------------------------------------------------- result -- */

function ResultView({ result }: { result: CalibrationResult }) {
  const startTitle = topicTitle(result.recommendedTopicSlug);
  const hasStrengths = result.strengths.length > 0;

  return (
    <div className="mx-auto max-w-lg">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
        Your starting line
      </p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[var(--ink)]">
        Nice — here’s a good place to start.
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
        Based on your answers, this is a comfortable on-ramp. You can always move
        around — nothing here is locked in.
      </p>

      <Card variant="accent" density="roomy" className="mt-8 space-y-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
          Start here
        </p>
        <p className="text-xl font-semibold tracking-tight text-[var(--ink)]">
          {startTitle}
        </p>
      </Card>

      <div className="mt-6 space-y-4">
        {hasStrengths ? (
          <div>
            <h2 className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
              You’re already comfortable with
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink)]">
              {formatList(result.strengths)}. That’s a strong foundation to keep
              building on.
            </p>
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-[var(--ink)]">
            No pressure at all — we’ll begin somewhere calm and find your footing
            together.
          </p>
        )}

        {result.buildOn.length > 0 ? (
          <div>
            <h2 className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]">
              A good next step
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink)]">
              Growing into {formatList(result.buildOn)} from here.
            </p>
          </div>
        ) : null}
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        {/* /plan lands in Phase 5; a placeholder/404 here is expected for now. */}
        <Link
          href="/plan"
          className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent)] px-5 text-[15px] font-medium text-[var(--accent-fg)] transition-colors hover:border-[var(--accent-hover)] hover:bg-[var(--accent-hover)] focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none sm:flex-1"
        >
          See my plan
        </Link>
        <Link
          href="/learn"
          className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-5 text-[15px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none sm:flex-1"
        >
          Browse all topics
        </Link>
      </div>
    </div>
  );
}

/** Join titles into calm prose: "A", "A and B", or "A, B and C". */
function formatList(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
