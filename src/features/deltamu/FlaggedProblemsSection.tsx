"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { MathText } from "@/features/stem/desk/StemMath";
import { difficultyLabel, type DifficultyLevel } from "./difficulty";
import {
  clearFlaggedProblems,
  formatFlaggedProblemsJson,
  readFlaggedProblems,
  removeFlaggedProblem,
  type FlaggedProblemRecord,
} from "./flaggedProblems";
import { getNode } from "./graph";

function formatFlaggedStamp(createdAt: number): string {
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(createdAt);
}

function difficultyName(level: DifficultyLevel | null): string | null {
  if (level === 1 || level === 2 || level === 3) return difficultyLabel(level);
  return null;
}

export function FlaggedProblemsSection() {
  const [items, setItems] = useState<FlaggedProblemRecord[] | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [copyNote, setCopyNote] = useState<string | null>(null);
  const [fallbackJson, setFallbackJson] = useState<string | null>(null);

  useEffect(() => {
    setItems(readFlaggedProblems());
  }, []);

  const handleCopy = async () => {
    if (!items || items.length === 0) return;
    const json = formatFlaggedProblemsJson(items);
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(json);
      setFallbackJson(null);
      setCopyNote("Copied JSON for fixing.");
    } catch {
      setCopyNote(null);
      setFallbackJson(json);
    }
  };

  const handleRemove = (id: string) => {
    setItems(removeFlaggedProblem(id));
    setConfirmClear(false);
    setCopyNote(null);
    setFallbackJson(null);
  };

  const handleClear = () => {
    setItems(clearFlaggedProblems());
    setConfirmClear(false);
    setCopyNote(null);
    setFallbackJson(null);
  };

  return (
    <div role="region" aria-label="Flagged problems" className="os-frame min-w-0 max-w-full space-y-4 p-4">
      {items === null ? (
        <p className="text-sm text-[var(--muted)]">Loading flagged problems…</p>
      ) : (
        <p className="tabular text-sm text-[var(--muted)]">{items.length} flagged</p>
      )}

      {items !== null && items.length === 0 ? (
        <p className="text-sm leading-relaxed text-[var(--muted)]">
          Flag a problem during practice and it will be listed here.
        </p>
      ) : null}

      {items !== null && items.length > 0 ? (
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={() => void handleCopy()}>
            Copy JSON for fixing
          </Button>
          {!confirmClear ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setConfirmClear(true);
                setCopyNote(null);
              }}
            >
              Clear all
            </Button>
          ) : (
            <div className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-2.5 py-1">
              <span className="text-xs text-[var(--ink)]">Clear every flagged problem?</span>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex min-h-10 items-center rounded-[var(--radius)] px-2.5 text-xs font-semibold text-[var(--warn)] hover:bg-[var(--surface)]"
              >
                Confirm clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="inline-flex min-h-10 items-center rounded-[var(--radius)] px-2.5 text-xs text-[var(--muted)] hover:text-[var(--ink)]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      ) : null}

      {copyNote ? (
        <p aria-live="polite" className="text-xs leading-relaxed text-[var(--muted)]">
          {copyNote}
        </p>
      ) : null}

      {fallbackJson !== null ? (
        <textarea
          readOnly
          aria-label="Flagged problems JSON"
          value={fallbackJson}
          rows={8}
          className="min-w-0 w-full max-w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--ink)]"
        />
      ) : null}

      {items !== null && items.length > 0 ? (
        <ul className="min-w-0 max-w-full space-y-3">
          {items.map((item) => {
            const node = getNode(item.nodeId);
            const meta = [
              node ? `Tier ${node.tier}` : null,
              difficultyName(item.difficulty),
              item.patternId ? item.patternId : null,
            ].filter((part): part is string => Boolean(part));
            return (
              <li
                key={item.id}
                className="min-w-0 max-w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-3"
              >
                <div className="flex min-w-0 max-w-full flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 max-w-full">
                    <p className="text-sm font-medium text-[var(--ink)]">
                      {node?.title ?? item.nodeId}
                    </p>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      {meta.length > 0 ? `${meta.join(" · ")} · ` : null}
                      <time dateTime={new Date(item.createdAt).toISOString()}>
                        {formatFlaggedStamp(item.createdAt)}
                      </time>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemove(item.id)}
                    className="inline-flex min-h-10 shrink-0 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
                  >
                    Remove
                  </button>
                </div>
                <div
                  data-flag-prompt=""
                  className="mt-2 min-w-0 max-w-full overflow-x-auto text-sm text-[var(--ink)]"
                >
                  <MathText text={item.prompt} />
                </div>
                {item.note ? (
                  <p className="mt-2 break-words text-xs leading-relaxed text-[var(--ink)]">{item.note}</p>
                ) : null}
                {item.userAnswer.trim() ? (
                  <p className="mt-2 break-words text-xs text-[var(--muted)]">
                    Your answer:{" "}
                    <span className="font-mono text-[var(--ink)]">{item.userAnswer}</span>
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
