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
      data-testid="answer-preview"
      aria-hidden="true"
      className="min-h-7 w-full min-w-0 max-w-full overflow-x-auto text-base leading-7 text-[var(--ink)]"
    >
      {preview ? <MathText text={preview} /> : null}
    </div>
  );
}
