"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, RefreshCw } from "lucide-react";
import { DOMAIN_LABELS } from "./graph";
import { formatQueueMinutes, getDueReviewNodes, summarizeDailyQueue } from "./taskFeed";
import { useDeltaMuState } from "./useDeltaMuState";

export function ReviewQueueClient() {
  const { state, ready } = useDeltaMuState();
  if (!ready) return null;

  const now = Date.now();
  const due = getDueReviewNodes(state, now);
  const summary = summarizeDailyQueue(state, now);

  return (
    <section
      aria-labelledby="deltamu-review-heading"
      className="mb-8 min-w-0 rounded-[var(--radius-lg)] border border-[var(--hairline)] border-t-2 border-t-[var(--accent)] bg-[var(--surface)] p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="prep-meta">DeltaMu · FSRS Spaced Review</p>
          <h1 id="deltamu-review-heading" className="tabular mt-1.5 text-2xl font-semibold text-[var(--ink)]">
            {due.length > 0
              ? `${due.length} ${due.length === 1 ? "concept" : "concepts"} ready for review`
              : "Memory Queue Caught Up"}
          </h1>
          {due.length > 0 ? (
            <p className="tabular mt-1 text-sm text-[var(--muted)]">
              Due now · {formatQueueMinutes(summary.sittingMinutes)}
            </p>
          ) : null}
        </div>
        {due.length > 0 ? (
          <Link
            href={
              due.length >= 2
                ? "/session/review"
                : `/session/${due[0]!.node.id}?mode=review`
            }
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden />
            <span>{due.length >= 2 ? "Start Interleaved Review" : "Review Next"}</span>
          </Link>
        ) : null}
      </div>

      {summary.openSlipCount > 0 || due.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {summary.openSlipCount > 0 ? (
            <Link
              href="/session/slips"
              className="inline-flex min-h-10 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--accent)] transition-colors hover:border-[var(--accent)]"
            >
              Repair slips
            </Link>
          ) : null}
          {due.length > 0 ? (
            <Link
              href="/today"
              className="inline-flex min-h-10 items-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
            >
              Today&rsquo;s Feed
            </Link>
          ) : null}
        </div>
      ) : null}

      {due.length === 0 ? (
        <div className="mt-4 flex items-center gap-2.5 text-sm text-[var(--muted)]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--ok)]" aria-hidden />
          <span>
            No mastered math concepts are decaying yet. Keep advancing in{" "}
            <Link href="/today" className="font-medium text-[var(--accent)] underline">
              Today&rsquo;s Feed
            </Link>{" "}
            or run a{" "}
            <Link href="/session/quiz" className="font-medium text-[var(--accent)] underline">
              Mixed Mastery Quiz
            </Link>
            .
          </span>
        </div>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {due.map((item) => (
            <li key={item.node.id}>
              <Link
                href={`/session/${item.node.id}?mode=review`}
                className="flex min-w-0 items-center justify-between gap-4 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-3.5 transition-colors hover:border-[var(--accent)]"
              >
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold text-[var(--ink)]">
                    {item.node.title}
                  </p>
                  <p className="tabular mt-0.5 break-words font-mono text-xs text-[var(--muted)]">
                    {DOMAIN_LABELS[item.node.domain]} · Retention ~
                    {Math.round(item.retrievability * 100)}%
                  </p>
                  <p className="tabular mt-0.5 font-mono text-xs text-[var(--muted)]">
                    Due now · {formatQueueMinutes(3)}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {summary.upcomingReviews.length > 0 ? (
        <div className="mt-5 min-w-0">
          <h2 className="text-sm font-semibold text-[var(--ink)]">Upcoming</h2>
          <ul className="mt-2.5 space-y-2.5">
            {summary.upcomingReviews.map((item) => (
              <li key={item.nodeId}>
                <Link
                  href={item.href}
                  className="flex min-w-0 items-center justify-between gap-4 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-3.5 transition-colors hover:border-[var(--accent)]"
                >
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold text-[var(--ink)]">{item.title}</p>
                    <p className="tabular mt-0.5 font-mono text-xs text-[var(--muted)]">
                      Upcoming · {formatQueueMinutes(3)}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-medium text-[var(--accent)]">Practice early</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
