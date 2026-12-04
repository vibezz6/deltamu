"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { recordReviewVerdict } from "./actions";
import type { ReviewDrillItem } from "./drillModel";
import { BilingualText } from "@/features/stem/desk/BilingualText";
import { shortEnglishTitle, splitBilingual } from "@/features/stem/desk/bilingual";
import { MathText } from "@/features/stem/desk/StemMath";

function DrillMath({
  text,
  className,
  testId,
}: {
  text: string;
  className?: string;
  testId?: string;
}) {
  return (
    <p className={className} data-testid={testId}>
      <MathText text={text} />
    </p>
  );
}

/**
 * ReviewDrill — one due problem at a time, on the same desk chrome as lessons.
 * Verdicts still go through recordReviewVerdict (SRS). Not useDeskSession.
 */
export function ReviewDrill({
  items,
  onVerdict,
}: {
  items: ReviewDrillItem[];
  onVerdict?: (id: string, understood: boolean) => Promise<{ ok: boolean; mastered?: boolean }>;
}) {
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
      await (onVerdict ?? recordReviewVerdict)(id, understood);
      setReviewedCount((c) => c + 1);
      setRevealed(false);
      setIndex((i) => i + 1);
    });
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "TEXTAREA" || tag === "INPUT" || target?.closest("a, button")) return;
      event.preventDefault();
      if (!revealed) setRevealed(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [revealed]);

  if (done) {
    return (
      <div className="desk-body desk-close">
        <p className="desk-kicker">Review</p>
        <h2 className="text-[1.5rem] font-semibold tracking-tight">That&rsquo;s the set.</h2>
        <p className="mt-3 text-[0.95rem] leading-relaxed text-[var(--muted)]">
          You gave {reviewedCount} {reviewedCount === 1 ? "item" : "items"} a second
          look. Each comes back when it&rsquo;s due.
        </p>
        <div className="desk-actions">
          <Link
            href="/today"
            className="inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-fg)] outline-none focus-visible:shadow-[var(--focus-ring)]"
          >
            Open Today
          </Link>
          <Link
            href="/learn"
            className="inline-flex min-h-11 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)] outline-none focus-visible:shadow-[var(--focus-ring)]"
          >
            Track A
          </Link>
        </div>
      </div>
    );
  }

  const bilingual = Boolean(
    splitBilingual(current.prompt).es ||
      (current.answerText && splitBilingual(current.answerText).es) ||
      (current.explanation && splitBilingual(current.explanation).es),
  );
  const Copy = bilingual ? BilingualText : DrillMath;

  return (
    <div className="desk-body" data-desk={bilingual ? "english" : "math"}>
      <div className="desk-top">
        <p className="desk-kicker">Review</p>
        <span className="desk-count" data-testid="desk-progress">
          {index + 1} / {items.length}
        </span>
      </div>
      <div
        className="desk-bar"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={items.length}
        aria-valuenow={index + 1}
        aria-label="Review progress"
      >
        <span style={{ width: `${((index + (revealed ? 1 : 0)) / items.length) * 100}%` }} />
      </div>

      {current.lessonTitle ? (
        <p className="mt-6 text-sm text-[var(--muted)]">
          {bilingual ? shortEnglishTitle(current.lessonTitle) : current.lessonTitle}
        </p>
      ) : null}

      <Copy text={current.prompt} className="desk-stem mt-3" testId="desk-stem" />
      <p className="desk-hint">Work this on paper, then check.</p>

      {revealed ? (
        <div className="desk-why">
          <div className="desk-why-label">Why</div>
          {current.answerText ? (
            <Copy text={current.answerText} className="desk-solution" />
          ) : null}
          {current.explanation ? (
            <Copy text={current.explanation} className="desk-explain" />
          ) : null}
        </div>
      ) : null}

      <div className="desk-actions">
        {revealed ? (
          <>
            <Button
              data-step-action
              onClick={() => submit(true)}
              disabled={pending}
              loading={pending}
            >
              Got it now
            </Button>
            <Button
              data-step-action
              variant="ghost"
              onClick={() => submit(false)}
              disabled={pending}
            >
              Still shaky
            </Button>
          </>
        ) : (
          <Button data-step-action variant="secondary" onClick={() => setRevealed(true)}>
            Show solution
          </Button>
        )}
      </div>
    </div>
  );
}
