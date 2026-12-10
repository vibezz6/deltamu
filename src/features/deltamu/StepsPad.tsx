"use client";

import { useEffect, useRef, useState } from "react";
import { AnswerPreview } from "./AnswerPreview";
import { checkStep, extractAnswerFromStep } from "./stepCheck";

interface StepRow {
  id: number;
  text: string;
}

const controlClass =
  "inline-flex min-h-10 shrink-0 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--ink)] outline-none transition-colors hover:border-[var(--accent)] focus-visible:shadow-[var(--focus-ring)] disabled:cursor-not-allowed disabled:border-[var(--hairline)] disabled:bg-[var(--bg)] disabled:text-[var(--muted)] disabled:hover:border-[var(--hairline)]";

const accentControlClass =
  "inline-flex min-h-10 shrink-0 items-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--ink)] outline-none transition-colors hover:bg-[var(--surface)] focus-visible:shadow-[var(--focus-ring)] disabled:cursor-not-allowed disabled:border-[var(--hairline)] disabled:bg-[var(--bg)] disabled:text-[var(--muted)] disabled:hover:bg-[var(--bg)]";

export function StepsPad({
  active,
  onUseAnswer,
}: {
  active: boolean;
  onUseAnswer?: (value: string) => void;
}) {
  const seq = useRef(1);
  const activeRef = useRef(active);
  const pendingFocus = useRef<number | null>(null);
  const inputRefs = useRef(new Map<number, HTMLInputElement>());
  const [rows, setRows] = useState<StepRow[]>([{ id: 1, text: "" }]);
  const [focusId, setFocusId] = useState(1);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const id = pendingFocus.current;
    if (id == null || !activeRef.current) return;
    pendingFocus.current = null;
    inputRefs.current.get(id)?.focus();
  });

  function nextId(): number {
    seq.current += 1;
    return seq.current;
  }

  function focusRow(id: number) {
    pendingFocus.current = id;
    setFocusId(id);
  }

  function appendRow(text = "") {
    const row = { id: nextId(), text };
    setRows((current) => [...current, row]);
    focusRow(row.id);
  }

  function updateRow(id: number, text: string) {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, text } : row)));
  }

  function deleteRow(id: number) {
    setRows((current) => {
      if (current.length <= 1) return current.map((row) => ({ ...row, text: "" }));
      const next = current.filter((row) => row.id !== id);
      return next.length > 0 ? next : current;
    });
    if (focusId === id) {
      const remaining = rows.filter((row) => row.id !== id);
      const fallback = remaining[remaining.length - 1];
      if (fallback) setFocusId(fallback.id);
    }
  }

  function duplicatePrev() {
    const source = [...rows].reverse().find((row) => row.text.trim());
    if (!source) return;
    const current = rows.find((row) => row.id === focusId);
    if (current && !current.text.trim()) {
      updateRow(focusId, source.text);
      focusRow(focusId);
      return;
    }
    appendRow(source.text);
  }

  function clearSteps() {
    const row = { id: nextId(), text: "" };
    setRows([row]);
    focusRow(row.id);
  }

  function useAnswer() {
    const focused = rows.find((row) => row.id === focusId);
    const source = focused?.text.trim()
      ? focused.text
      : [...rows].reverse().find((row) => row.text.trim())?.text;
    if (!source?.trim()) return;
    onUseAnswer?.(extractAnswerFromStep(source));
  }

  const hasContent = rows.some((row) => row.text.trim());

  return (
    <div className="min-w-0 max-w-full space-y-3">
      <ol className="min-w-0 max-w-full space-y-3">
        {rows.map((row, index) => {
          const prior = previousNonEmpty(rows, index);
          const verdict =
            row.text.trim() && prior ? checkStep(prior, row.text) : { status: "note" as const };
          const inputId = `deltamu-step-${row.id}`;
          return (
            <li key={row.id} className="min-w-0 max-w-full">
              <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
                <label
                  htmlFor={inputId}
                  className="tabular font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]"
                >
                  Step {index + 1}
                </label>
                {verdict.status === "equivalent" ? (
                  <span className="font-mono text-[10px] font-medium text-[var(--ok)]">
                    Equivalent
                  </span>
                ) : null}
                {verdict.status === "mismatch" ? (
                  <span className="font-mono text-[10px] font-medium text-[var(--warn)]">
                    Check this step
                  </span>
                ) : null}
                <button
                  type="button"
                  aria-label={`Delete step ${index + 1}`}
                  onClick={() => deleteRow(row.id)}
                  className={`${controlClass} ml-auto`}
                >
                  Delete
                </button>
              </div>
              <input
                id={inputId}
                ref={(node) => {
                  if (node) inputRefs.current.set(row.id, node);
                  else inputRefs.current.delete(row.id);
                }}
                aria-label={`Step ${index + 1}`}
                value={row.text}
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                onFocus={() => setFocusId(row.id)}
                onChange={(event) => updateRow(row.id, event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                  event.preventDefault();
                  event.stopPropagation();
                  appendRow();
                }}
                className="mt-1 min-h-11 w-full min-w-0 max-w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3 py-2.5 font-mono text-sm text-[var(--ink)] outline-none focus-visible:shadow-[var(--focus-ring)]"
              />
              <AnswerPreview value={row.text} />
            </li>
          );
        })}
      </ol>
      <div className="flex min-w-0 max-w-full flex-wrap gap-1.5">
        <button type="button" onClick={() => appendRow()} className={controlClass}>
          + Step
        </button>
        <button
          type="button"
          onClick={duplicatePrev}
          disabled={!hasContent}
          className={controlClass}
        >
          Duplicate prev
        </button>
        <button type="button" onClick={clearSteps} className={controlClass}>
          Clear steps
        </button>
        <button
          type="button"
          onClick={useAnswer}
          disabled={!hasContent || !onUseAnswer}
          className={accentControlClass}
        >
          Use as answer
        </button>
      </div>
    </div>
  );
}

function previousNonEmpty(rows: StepRow[], index: number): string | null {
  for (let i = index - 1; i >= 0; i--) {
    const text = rows[i]?.text ?? "";
    if (text.trim()) return text;
  }
  return null;
}
