"use client";

import { useMemo, useState } from "react";
import { MathText } from "@/features/stem/desk/StemMath";
import { AnswerPreview } from "./AnswerPreview";
import { describeExpectedFormat } from "./answerFormat";
import { generateProblem } from "./generators";
import { LESSON_TRANSFER_PATTERNS } from "./lessonTransfer";
import { formatChoiceToMath } from "./MathFormat";
import { gradeQuickCheck, quickCheckSeed } from "./quickCheckSeeds";

/** One low-stakes problem on the learn card. It never writes mastery or XP. */
export function QuickCheck({ nodeId }: { nodeId: string }) {
  const problem = useMemo(
    () =>
      generateProblem(
        nodeId,
        quickCheckSeed(nodeId),
        1,
        LESSON_TRANSFER_PATTERNS[nodeId]?.learn,
      ),
    [nodeId],
  );
  const [typed, setTyped] = useState("");
  const [verdict, setVerdict] = useState<"correct" | "incorrect" | null>(null);
  const formatCue = describeExpectedFormat(problem);

  return (
    <div
      role="region"
      aria-label="Quick check"
      className="mt-8 min-w-0 max-w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-4"
    >
      <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
        Quick check
      </p>
      <p className="mt-2 min-w-0 max-w-full text-base font-medium leading-relaxed text-[var(--ink)]">
        <MathText text={problem.prompt} />
      </p>
      <form
        className="mt-4 min-w-0 space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (verdict || !typed.trim()) return;
          const grade = gradeQuickCheck(typed, problem);
          if (grade === "empty") return;
          setVerdict(grade);
        }}
      >
        <input
          type="text"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          aria-label="Quick check answer"
          aria-describedby={formatCue ? "quick-check-format-cue" : undefined}
          placeholder="Your answer"
          className="min-h-11 w-full min-w-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-3 font-mono text-base text-[var(--ink)] placeholder:text-[var(--muted)]"
        />
        {formatCue ? (
          <p id="quick-check-format-cue" className="font-mono text-[11px] text-[var(--muted)]">
            {formatCue}
          </p>
        ) : null}
        <AnswerPreview value={typed} />
        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="submit"
            disabled={!typed.trim() || verdict !== null}
            className="inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--ink)] hover:border-[var(--accent)] disabled:cursor-not-allowed disabled:border-[var(--hairline)] disabled:bg-[var(--bg)] disabled:text-[var(--muted)] disabled:hover:border-[var(--hairline)]"
          >
            Check
          </button>
        </div>
      </form>
      {verdict === "correct" ? (
        <p className="mt-3 text-sm font-medium text-[var(--ok)]">
          Spot on — ready for mastery practice
        </p>
      ) : null}
      {verdict === "incorrect" ? (
        <div className="mt-3 min-w-0 max-w-full">
          <p className="text-sm font-medium text-[var(--ink)]">Not quite — see why</p>
          <p className="mt-2 min-w-0 max-w-full overflow-x-auto font-mono text-xs font-semibold text-[var(--ok)]">
            Answer: <MathText text={formatChoiceToMath(problem.answer)} />
          </p>
          <ol className="mt-2 min-w-0 max-w-full list-decimal space-y-1.5 pl-5 text-sm text-[var(--muted)]">
            {problem.steps.map((step, index) => (
              <li key={index} className="min-w-0 max-w-full overflow-x-auto">
                <MathText text={step} />
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </div>
  );
}
