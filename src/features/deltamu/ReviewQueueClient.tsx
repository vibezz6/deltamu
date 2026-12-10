"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { DOMAIN_LABELS, KNOWLEDGE_GRAPH } from "./graph";
import { generateMentorBriefing } from "./mentorEngine";
import { computeOperativeProfile } from "./operative";
import {
  formatQueueMinutes,
  getDueReviewNodes,
  getLatestQuizBreakdown,
  summarizeDailyQueue,
} from "./taskFeed";
import { useDeltaMuState } from "./useDeltaMuState";

function stageMath(formula: string | undefined, idea: string): string {
  if (formula) return formula.includes("$") ? formula : `$${formula}$`;
  return idea;
}

function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

const BAND_LABEL = {
  "needs-repair": "Needs Repair",
  steady: "Steady",
  fast: "Fast",
} as const;

const BAND_CLASS = {
  "needs-repair": "text-[var(--warn)]",
  steady: "text-[var(--muted)]",
  fast: "text-[var(--ok)]",
} as const;

export function ReviewQueueClient() {
  const { state, ready } = useDeltaMuState();
  const now = ready ? Date.now() : 0;
  if (!ready) return null;
  const due = getDueReviewNodes(state, now);
  const summary = summarizeDailyQueue(state, now);
  const profile = computeOperativeProfile(state, now);
  const briefing = generateMentorBriefing(state, now);
  const breakdown = getLatestQuizBreakdown(state);
  const repairCount = due.filter((item) => item.needsRepair).length;
  const mastered = KNOWLEDGE_GRAPH.filter((node) => state.mastery[node.id]?.status === "mastered")
    .slice()
    .sort(
      (a, b) =>
        (state.mastery[b.id]?.lastReviewedAt ?? 0) - (state.mastery[a.id]?.lastReviewedAt ?? 0),
    )
    .slice(0, 4);

  return (
    <div className="mb-8 min-w-0 space-y-4">
      <section className="os-frame min-w-0 p-4" aria-label="Mission telemetry">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="min-w-0">
            <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Due Today</dt>
            <dd className="tabular mt-1 font-mono text-lg text-[var(--ink)]">{due.length}</dd>
          </div>
          <div className="min-w-0">
            <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Needs Repair</dt>
            <dd className="tabular mt-1 font-mono text-lg text-[var(--warn)]">{repairCount}</dd>
          </div>
          <div className="min-w-0">
            <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Avg Retention</dt>
            <dd className="tabular mt-1 font-mono text-lg text-[var(--ok)]">{profile.avgRetentionPct}%</dd>
          </div>
          <div className="min-w-0">
            <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">Open Slips</dt>
            <dd className="tabular mt-1 font-mono text-lg text-[var(--ink)]">{summary.openSlipCount}</dd>
          </div>
        </dl>
      </section>

      <div className="grid min-w-0 gap-4 lg:grid-cols-12">
        <div className="min-w-0 space-y-4 lg:col-span-8">
          <section className="os-frame os-frame-focal min-w-0 p-4 sm:p-5" aria-label="Latest mastery exam telemetry">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--cyan)]">
              Latest Mastery Exam Telemetry
            </p>
            {breakdown ? (
              <>
                <p className="tabular mt-3 font-mono text-sm text-[var(--ink)]">
                  {breakdown.correctCount}/{breakdown.totalQuestions} correct · +{breakdown.totalXp} XP ·{" "}
                  {formatSeconds(breakdown.totalResponseMs)}
                </p>
                <p className="mt-2 text-sm text-[var(--ok)]">
                  FIRe intervals updated on every correct retrieval in this exam.
                </p>
                <ul className="mt-4">
                  {breakdown.topics.map((topic) => (
                    <li
                      key={topic.nodeId}
                      className="grid min-w-0 grid-cols-1 items-center gap-2 border-b border-[var(--hairline)] py-2.5 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_8.5rem_auto]"
                    >
                      <div className="min-w-0">
                        <p className="break-words text-sm text-[var(--ink)]">{topic.title}</p>
                        <p className="tabular mt-0.5 font-mono text-xs text-[var(--muted)] sm:hidden">
                          {formatSeconds(topic.avgResponseMs)} · {topic.correct}/{topic.attempts}
                        </p>
                      </div>
                      <span className={`font-mono text-[12px] tracking-[0.04em] ${BAND_CLASS[topic.band]}`}>
                        {BAND_LABEL[topic.band]}
                      </span>
                      <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                        <span className="tabular hidden font-mono text-xs text-[var(--muted)] sm:inline">
                          {formatSeconds(topic.avgResponseMs)} · {topic.correct}/{topic.attempts}
                        </span>
                        <Link
                          href={topic.href}
                          className="inline-flex min-h-11 items-center bg-[var(--accent)] px-3 text-sm font-medium text-[var(--accent-fg)]"
                        >
                          {topic.band === "needs-repair" ? "Repair Now →" : "Practice"}
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <div className="mt-3">
                <p className="text-sm text-[var(--muted)]">
                  No mastery exam on record yet. Launch one when you want a mixed check, or start from the Command Center.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    href="/session/quiz"
                    className="inline-flex min-h-11 items-center bg-[var(--accent)] px-3 text-sm font-semibold text-[var(--accent-fg)]"
                  >
                    Launch Mastery Quiz
                  </Link>
                  <Link
                    href="/today"
                    className="inline-flex min-h-11 items-center border border-[var(--hairline)] px-3 text-sm text-[var(--ink)]"
                  >
                    Command Center
                  </Link>
                </div>
              </div>
            )}
          </section>

          <section
            aria-labelledby="deltamu-review-heading"
            className="os-frame os-frame-focal min-w-0 p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
                  Priority Stabilization Queue
                </p>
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
                    due.length >= 2 ? "/session/review" : `/session/${due[0]!.node.id}?mode=review`
                  }
                  className="inline-flex min-h-11 items-center gap-2 bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                >
                  <span>{due.length >= 2 ? "Start Interleaved Review" : "Review Next"}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              ) : null}
            </div>

            {summary.openSlipCount > 0 || due.length > 0 ? (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {summary.openSlipCount > 0 ? (
                  <Link
                    href="/session/slips"
                    className="inline-flex min-h-10 items-center border border-[var(--hairline)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--accent)]"
                  >
                    Repair slips
                  </Link>
                ) : null}
                {due.length > 0 ? (
                  <Link
                    href="/today"
                    className="inline-flex min-h-10 items-center border border-[var(--hairline)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--ink)]"
                  >
                    Today&rsquo;s Feed
                  </Link>
                ) : null}
              </div>
            ) : null}

            {due.length === 0 ? (
              <div className="mt-4 flex items-start gap-2.5 text-sm text-[var(--muted)]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ok)]" aria-hidden />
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
              <ul className="mt-4 border-t border-[var(--hairline)]">
                {due.map((item) => {
                  const retention = Math.round(item.retrievability * 100);
                  return (
                    <li key={item.node.id} className="border-b border-[var(--hairline)]">
                      <Link
                        href={`/session/${item.node.id}?mode=review`}
                        className="flex min-w-0 flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="flex min-w-0 flex-wrap items-center gap-2">
                            {item.needsRepair ? (
                              <span className="font-mono text-[11px] font-semibold tracking-[0.08em] text-[var(--warn)]">
                                [REPAIR]
                              </span>
                            ) : null}
                            <span className="break-words text-sm font-medium text-[var(--ink)]">{item.node.title}</span>
                          </p>
                          <p className="tabular mt-0.5 break-words font-mono text-xs text-[var(--muted)]">
                            {DOMAIN_LABELS[item.node.domain]} · Retention ~{retention}%
                          </p>
                          <p className="tabular mt-0.5 font-mono text-xs text-[var(--muted)]">
                            Due now · {formatQueueMinutes(3)}
                          </p>
                          {item.needsRepair ? (
                            <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--warn)]">
                              Needs Repair · Missed on Quiz
                            </p>
                          ) : (
                            <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ok)]">
                              FIRe coverage
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <span className="font-mono text-[11px] tracking-[0.14em] text-[var(--cyan)]">DUE</span>
                          <span className="inline-flex min-h-11 items-center bg-[var(--accent)] px-3 text-sm font-medium text-[var(--accent-fg)]">
                            {item.needsRepair ? "Start Repair →" : "Review →"}
                          </span>
                        </div>
                      </Link>
                    </li>
                  );
                })}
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
                        className="flex min-w-0 items-center justify-between gap-4 border border-[var(--hairline)] bg-[var(--bg)] p-3.5"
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
        </div>

        <aside className="min-w-0 space-y-4 lg:col-span-4">
          <section className="os-frame min-w-0 p-4" aria-label="Codex quick archive">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
              Codex Quick-Archive
            </h2>
            {mastered.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--muted)]">Mastered topics will archive here.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {mastered.map((node) => (
                  <li key={node.id} className="min-w-0 border border-[var(--hairline)] bg-[var(--sunken)] p-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                        {DOMAIN_LABELS[node.domain]}
                      </p>
                    </div>
                    <p className="mt-1 text-sm font-medium text-[var(--ink)]">{node.title}</p>
                    <div className="mt-2 overflow-x-auto text-sm text-[var(--ink)]">
                      <MathText text={stageMath(node.formula, node.idea)} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <Link
              href="/notebook"
              className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-[var(--accent)]"
            >
              Open Full Codex →
            </Link>
          </section>
          <section className="os-frame min-w-0 p-4" aria-label="AI Mentor research cue">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--cyan)]">
              AI Mentor Research Cue
            </p>
            <p className="mt-2 text-sm font-semibold text-[var(--ink)]">{briefing.headline}</p>
            <p className="mt-2 text-sm text-[var(--muted)]">
              <MathText text={briefing.body} />
            </p>
            <Link
              href="/mentor"
              className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-[var(--accent)]"
            >
              Open AI Mentor →
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
