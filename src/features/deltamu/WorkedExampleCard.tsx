"use client";

import { useState } from "react";
import { MathText } from "@/features/stem/desk/StemMath";
import { LessonDiagram } from "./LessonDiagram";
import { formatChoiceToMath } from "./MathFormat";
import type { WorkedExample } from "./types";

const primaryControlClass =
  "inline-flex min-h-10 items-center rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_35%,var(--hairline))] bg-[var(--accent-soft)] px-3.5 text-xs font-medium text-[var(--accent-text)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] focus-visible:shadow-[var(--focus-ring)]";

const secondaryControlClass =
  "inline-flex min-h-10 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]";

/** Worked example that can be read in full or revealed one step at a time. */
export function WorkedExampleCard({
  example,
  kicker,
  initialView = "all",
}: {
  example: WorkedExample;
  kicker: string;
  initialView?: "all" | "step";
}) {
  const [view, setView] = useState<"all" | "step">(initialView);
  const [shown, setShown] = useState(1);
  const steps = view === "all" ? example.steps : example.steps.slice(0, shown);
  const answerVisible = view === "all" || shown > example.steps.length;

  return (
    <div className="min-w-0 max-w-full rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface-2)]/70 p-4 sm:p-5">
      <p className="text-xs font-medium text-[var(--muted)]">{kicker}</p>
      <p className="mt-1.5 min-w-0 max-w-full overflow-x-auto text-base font-medium text-[var(--ink)]">
        <MathText text={example.prompt} />
      </p>
      {example.diagram ? <LessonDiagram diagram={example.diagram} /> : null}
      <ol
        aria-live={view === "step" ? "polite" : undefined}
        className="mt-3 min-w-0 max-w-full space-y-2 border-l-2 border-[color-mix(in_srgb,var(--accent)_35%,var(--hairline))] pl-3.5 text-sm leading-relaxed text-[var(--muted)]"
      >
        {steps.map((step, index) => (
          <li key={index} className="min-w-0 max-w-full overflow-x-auto">
            <MathText text={step} />
          </li>
        ))}
      </ol>
      {answerVisible ? (
        <p className="mt-3.5 min-w-0 max-w-full overflow-x-auto rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--ok)_28%,var(--hairline))] bg-[var(--surface)] px-3 py-2 font-mono text-xs font-semibold text-[var(--ok)]">
          Answer: <MathText text={formatChoiceToMath(example.answer)} />
        </p>
      ) : null}
      <div className="mt-3.5 flex flex-wrap items-center gap-2">
        {view === "step" && shown < example.steps.length ? (
          <button
            type="button"
            onClick={() => setShown((current) => current + 1)}
            className={primaryControlClass}
          >
            Reveal next step
          </button>
        ) : null}
        {view === "step" && shown === example.steps.length ? (
          <button
            type="button"
            onClick={() => setShown(example.steps.length + 1)}
            className={primaryControlClass}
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
            className={secondaryControlClass}
          >
            Step through
          </button>
        ) : (
          <button
            type="button"
            aria-pressed={true}
            onClick={() => setView("all")}
            className={secondaryControlClass}
          >
            Show all steps
          </button>
        )}
      </div>
    </div>
  );
}
