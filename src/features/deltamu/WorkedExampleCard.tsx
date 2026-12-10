"use client";

import { useState } from "react";
import { MathText } from "@/features/stem/desk/StemMath";
import { LessonDiagram } from "./LessonDiagram";
import { formatChoiceToMath } from "./MathFormat";
import type { WorkedExample } from "./types";

const controlClass =
  "inline-flex min-h-10 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 font-mono text-xs text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]";

/** Worked example that can be read in full or revealed one step at a time. */
export function WorkedExampleCard({
  example,
  kicker,
}: {
  example: WorkedExample;
  kicker: string;
}) {
  const [view, setView] = useState<"all" | "step">("all");
  const [shown, setShown] = useState(1);
  const steps = view === "all" ? example.steps : example.steps.slice(0, shown);
  const answerVisible = view === "all" || shown > example.steps.length;

  return (
    <div className="min-w-0 max-w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-4">
      <p className="font-mono text-[11px] text-[var(--muted)]">{kicker}</p>
      <p className="mt-1.5 min-w-0 max-w-full overflow-x-auto text-sm font-semibold text-[var(--ink)]">
        <MathText text={example.prompt} />
      </p>
      {example.diagram ? <LessonDiagram diagram={example.diagram} /> : null}
      <ol
        aria-live={view === "step" ? "polite" : undefined}
        className="mt-3 min-w-0 max-w-full space-y-1.5 border-l-2 border-[var(--hairline)] pl-3 text-sm text-[var(--muted)]"
      >
        {steps.map((step, index) => (
          <li key={index} className="min-w-0 max-w-full overflow-x-auto">
            <MathText text={step} />
          </li>
        ))}
      </ol>
      {answerVisible ? (
        <p className="mt-3 min-w-0 max-w-full overflow-x-auto font-mono text-xs font-semibold text-[var(--ok)]">
          Answer: <MathText text={formatChoiceToMath(example.answer)} />
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {view === "step" && shown < example.steps.length ? (
          <button type="button" onClick={() => setShown((current) => current + 1)} className={controlClass}>
            Reveal next step
          </button>
        ) : null}
        {view === "step" && shown === example.steps.length ? (
          <button
            type="button"
            onClick={() => setShown(example.steps.length + 1)}
            className={controlClass}
          >
            Reveal answer
          </button>
        ) : null}
        {view === "all" ? (
          <button
            type="button"
            aria-pressed={false}
            onClick={() => {
              setShown(1);
              setView("step");
            }}
            className={controlClass}
          >
            Step through
          </button>
        ) : (
          <button type="button" aria-pressed={true} onClick={() => setView("all")} className={controlClass}>
            Show all steps
          </button>
        )}
      </div>
    </div>
  );
}
