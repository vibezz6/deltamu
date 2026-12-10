"use client";

import { MathText } from "@/features/stem/desk/StemMath";
import { previewTypedAnswer } from "./MathFormat";

/**
 * Reserved slot under a typed answer. Math mounts only for a complete,
 * KaTeX-clean fragment so partial typing stays blank.
 */
export function AnswerPreview({ value }: { value: string }) {
  const preview = previewTypedAnswer(value);
  return (
    <div
      className={
        preview
          ? "flex w-full min-w-0 max-w-full items-center gap-2 border border-[var(--hairline)] bg-[var(--sunken)] px-3 py-1"
          : "w-full min-w-0 max-w-full border border-transparent"
      }
    >
      <div
        data-testid="answer-preview"
        aria-hidden="true"
        className={
          preview
            ? "min-h-10 min-w-0 max-w-full flex-1 overflow-x-auto overflow-y-hidden py-1 text-base leading-8 text-[var(--ink)]"
            : "min-h-5 w-full min-w-0 max-w-full overflow-x-auto overflow-y-hidden text-base leading-8 text-[var(--ink)]"
        }
      >
        {preview ? <MathText text={preview} /> : null}
      </div>
      {preview ? (
        <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
          Preview
        </span>
      ) : null}
    </div>
  );
}
