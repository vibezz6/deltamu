"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { recordReviewVerdict } from "./actions";
import type { ReviewDrillItem } from "./drillModel";

const MICROLABEL = "font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]";

/**
 * ReviewDrill — the active review loop, one item at a time.
 *
 * The learner reads a due problem, works it on paper, reveals the answer to
 * self-check, then reports "Understood" or "Still shaky." Each verdict calls the
 * owner-only `recordReviewVerdict` server action, which reschedules the item on
 * the SRS ladder (or retires it once mastered).
 *
 * This island holds NO Supabase client and no secret — it only ever receives
 * already-formatted {@link ReviewDrillItem}s and sends back a row id + a
 * boolean. All authorization lives in the server action under owner-only RLS.
 */
export function ReviewDrill({ items }: { items: ReviewDrillItem[] }) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [pending, startTransition] = useTransition();

  const current = items[index];
  const done = index >= items.length;

  function submit(understood: boolean) {
    if (!current || pending) return;
    const id = current.reviewItemId;
    startTransition(async () => {
      // Best-effort: the action never throws (it resolves to a result). Advance
      // regardless so the drill always moves forward, even offline.
      await recordReviewVerdict(id, understood);
      setReviewedCount((c) => c + 1);
      setRevealed(false);
      setIndex((i) => i + 1);
    });
  }

  if (done) {
    return (
      <Card variant="quiet" density="roomy" className="space-y-3">
        <p className={MICROLABEL}>Review</p>
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-[var(--ink)]">
          <Check className="h-4 w-4 text-[var(--accent)]" aria-hidden /> That&rsquo;s the set.
        </h2>
        <p className="text-sm leading-relaxed text-[var(--muted)]">
          You gave {reviewedCount} {reviewedCount === 1 ? "item" : "items"} a second
          look. Each comes back when it&rsquo;s due — no need to chase it.
        </p>
        <div className="flex flex-wrap gap-4 pt-1">
          <Link
            href="/dashboard"
            className="text-sm text-[var(--accent)] underline-offset-4 hover:underline"
          >
            Back to dashboard
          </Link>
          <Link
            href="/learn"
            className="text-sm text-[var(--muted)] underline-offset-4 hover:text-[var(--ink)] hover:underline"
          >
            Start a lesson
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <Card density="roomy" className="space-y-5">
      <div className="flex items-baseline justify-between gap-3">
        <p className={MICROLABEL}>
          Review · {index + 1} of {items.length}
        </p>
        {current.lessonTitle ? (
          <span className="min-w-0 truncate text-xs text-[var(--muted)]">{current.lessonTitle}</span>
        ) : null}
      </div>

      <p className="text-lg font-medium leading-relaxed text-[var(--ink)]">{current.prompt}</p>

      {!revealed ? (
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-[var(--muted)]">
            Work it through on paper, then check yourself.
          </p>
          <Button variant="secondary" onClick={() => setRevealed(true)}>
            Show the answer
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {current.answerText ? (
            <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] p-4">
              <p className={MICROLABEL}>Answer</p>
              <p className="mt-1.5 font-mono text-[15px] text-[var(--ink)]">{current.answerText}</p>
            </div>
          ) : null}
          {current.explanation ? (
            <p className="text-sm leading-relaxed text-[var(--muted)]">{current.explanation}</p>
          ) : null}

          <div className="space-y-2 border-t border-[var(--hairline)] pt-4">
            <p className="text-sm text-[var(--muted)]">How did that land?</p>
            <div className="flex gap-2">
              <Button variant="primary" onClick={() => submit(true)} disabled={pending} loading={pending}>
                Understood
              </Button>
              <Button variant="secondary" onClick={() => submit(false)} disabled={pending}>
                Still shaky
              </Button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
