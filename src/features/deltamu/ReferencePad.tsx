"use client";

import { MathText } from "@/features/stem/desk/StemMath";
import { TeachVisual } from "@/features/stem/TeachVisual";
import { formatChoiceToMath } from "./MathFormat";
import type { KnowledgeNode } from "./types";

/** In-session concept card: idea, formula, diagram, and both worked examples. */
export function ReferencePad({ node }: { node: KnowledgeNode }) {
  return (
    <div
      role="region"
      aria-label="Reference notes"
      tabIndex={0}
      className="min-w-0 max-w-full space-y-4 outline-none focus-visible:shadow-[var(--focus-ring)]"
    >
      <div className="min-w-0 max-w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--accent)]">
          Core Idea
        </p>
        <p className="mt-1.5 min-w-0 max-w-full text-sm leading-relaxed text-[var(--ink)]">
          <MathText text={node.idea} />
        </p>
        {node.calculusBridge ? (
          <div className="mt-3 min-w-0 max-w-full overflow-x-auto border-t border-[var(--hairline)] pt-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
              Why Calculus needs this
            </p>
            <p className="mt-1.5 min-w-0 max-w-full text-sm leading-relaxed text-[var(--ink)]">
              <MathText text={node.calculusBridge} />
            </p>
          </div>
        ) : null}
        {node.formula ? (
          <div className="mt-3 min-w-0 max-w-full overflow-x-auto border-t border-[var(--hairline)] pt-3 text-sm text-[var(--ink)]">
            <MathText text={`$$${node.formula}$$`} />
          </div>
        ) : null}
        {node.diagram ? (
          <div className="min-w-0 max-w-full overflow-x-auto">
            <TeachVisual visual={node.diagram} />
          </div>
        ) : null}
      </div>

      <div className="min-w-0 max-w-full space-y-3">
        <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.15em] text-[var(--muted)]">
          Worked Examples
        </h2>
        {node.workedExamples.map((example, index) => (
          <div
            key={example.title}
            className="min-w-0 max-w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-3"
          >
            <p className="font-mono text-[11px] text-[var(--muted)]">
              Example {index + 1} · {example.title}
            </p>
            <p className="mt-1.5 min-w-0 max-w-full text-sm font-semibold text-[var(--ink)]">
              <MathText text={example.prompt} />
            </p>
            {example.diagram ? (
              <div className="min-w-0 max-w-full overflow-x-auto">
                <TeachVisual visual={example.diagram} />
              </div>
            ) : null}
            <ol className="mt-3 min-w-0 max-w-full list-decimal space-y-1.5 pl-5 text-sm text-[var(--muted)]">
              {example.steps.map((step, stepIndex) => (
                <li key={stepIndex} className="min-w-0 max-w-full overflow-x-auto">
                  <MathText text={step} />
                </li>
              ))}
            </ol>
            <p className="mt-3 min-w-0 max-w-full overflow-x-auto font-mono text-xs font-semibold text-[var(--ok)]">
              Answer: <MathText text={formatChoiceToMath(example.answer)} />
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
