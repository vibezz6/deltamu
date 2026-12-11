"use client";

import { useState } from "react";
import Link from "next/link";
import { MathText } from "@/features/stem/desk/StemMath";
import { FireHorizon, type RetentionPoint } from "./FireHorizon";
import { getNode, KNOWLEDGE_GRAPH } from "./graph";
import { retrievability } from "./mastery";
import { computeOperativeProfile } from "./operative";
import { activeMistakeSlips } from "./storage";
import {
  formatQueueMinutes,
  getDueReviewNodes,
  getLatestQuizBreakdown,
  summarizeDailyQueue,
} from "./taskFeed";
import type { StudyEvent } from "./types";
import { useDeltaMuState } from "./useDeltaMuState";

const DAY_MS = 24 * 60 * 60 * 1000;

function formatSpan(ms: number): string {
  const hours = Math.round(Math.abs(ms) / 3_600_000);
  if (hours < 1) return "<1h";
  if (hours < 48) return `${hours}h`;
  return `${Math.max(1, Math.round(hours / 24))}d`;
}

function latestEvent(events: StudyEvent[]): StudyEvent | null {
  let latest: StudyEvent | null = null;
  for (const event of events) {
    if (!latest || event.createdAt > latest.createdAt) latest = event;
  }
  return latest;
}

export function ReviewQueueClient() {
  const { state, ready } = useDeltaMuState();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const now = ready ? Date.now() : 0;
  if (!ready) return null;

  const due = getDueReviewNodes(state, now);
  const summary = summarizeDailyQueue(state, now);
  const profile = computeOperativeProfile(state, now);
  const breakdown = getLatestQuizBreakdown(state);
  const slips = activeMistakeSlips(state);
  const repairDue = due.filter((item) => item.needsRepair).length;
  const needsRepair = repairDue > 0 ? repairDue : summary.openSlipCount;
  const dueIds = new Set(due.map((item) => item.node.id));
  const repairIds = new Set(due.filter((item) => item.needsRepair).map((item) => item.node.id));

  const points: RetentionPoint[] = [];
  let stabilitySum = 0;
  for (const node of KNOWLEDGE_GRAPH) {
    const record = state.mastery[node.id];
    if (!record || record.status !== "mastered") continue;
    const elapsedDays = record.lastReviewedAt ? Math.max(0, (now - record.lastReviewedAt) / DAY_MS) : 0;
    const kind = repairIds.has(node.id) ? "repair" : dueIds.has(node.id) ? "due" : "held";
    stabilitySum += record.stabilityDays;
    points.push({
      id: node.id,
      title: node.title,
      label: node.shortTitle,
      elapsedDays,
      retrievability: retrievability(record, now),
      stabilityDays: record.stabilityDays,
      kind,
      href: dueIds.has(node.id) ? `/session/${node.id}?mode=review` : `/session/${node.id}`,
    });
  }

  const horizonDays = points.length === 0 ? 0 : Math.max(0, Math.round(stabilitySum / points.length));
  const modelStability = points.length === 0 ? 14 : Math.max(1, horizonDays);
  const nextDecay = due.length > 0 ? "now" : summary.upcomingReviews[0] ? formatSpan(summary.upcomingReviews[0].dueAt - now) : "—";
  const activeId = points.some((point) => point.id === selectedId) ? selectedId : (points[0]?.id ?? null);
  const flight = latestEvent(state.events);
  const flightNode = flight ? getNode(flight.nodeId) : undefined;
  const flightLine = breakdown
    ? `Mastery Exam · ${breakdown.correctCount}/${breakdown.totalQuestions} · +${breakdown.totalXp} XP`
    : flight
      ? `${flightNode?.title ?? "Flight"} · ${flight.kind} · ${flight.correct ? "held" : "slip"} · +${flight.xpEarned} XP`
      : "Day 1 ready · no flight recorded yet";

  const ribbon = [
    { label: "FIRe STABILITY", value: `${profile.avgRetentionPct}%`, tone: "text-[var(--cyan)]" },
    { label: "DUE NOW", value: String(due.length), tone: "text-[var(--ink)]" },
    { label: "NEEDS REPAIR", value: String(needsRepair), tone: "text-[var(--warn)]" },
    { label: "RETENTION HORIZON", value: `${horizonDays}d`, tone: "text-[var(--ink)]" },
    { label: "NEXT DECAY", value: nextDecay, tone: "text-[var(--ink)]" },
  ] as const;

  const ledger = [...due].sort((a, b) => Number(b.needsRepair) - Number(a.needsRepair)).slice(0, 4);
  const flightHref = due.length >= 2 ? "/session/review" : due[0] ? `/session/${due[0].node.id}?mode=review` : null;
  const flightName = due.length >= 2 ? "Start Interleaved Review" : due.length === 1 ? "Review Next" : null;

  return (
    <div className="flex min-h-0 w-full min-w-0 flex-col lg:h-[calc(100dvh-6rem)] lg:max-h-[calc(100dvh-6rem)] lg:overflow-hidden">
      <div className="grid min-h-0 flex-1 items-stretch gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.85fr)]">
        <section aria-label="FIRe retention horizon" className="atelier-sheet flex min-h-0 min-w-0 flex-col overflow-hidden p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="os-kicker text-[var(--muted)]">Fire memory</p>
              <h2 className="atelier-serif mt-1 text-2xl tracking-tight text-[var(--ink)] sm:text-3xl">Retention Horizon</h2>
            </div>
            <p className="atelier-serif shrink-0 pt-1 text-right text-base italic text-[var(--muted)]">
              <MathText text="$R(t) = e^{-t/S}$" />
            </p>
          </div>
          <div className="mt-2 min-h-0 min-w-0">
            <FireHorizon
              compact
              points={points}
              modelStability={modelStability}
              masteredCount={profile.masteredCount}
              totalNodes={profile.totalNodes}
              selectedId={activeId}
              onSelect={setSelectedId}
            />
          </div>
          <div
            role="region"
            aria-label="Mission telemetry"
            className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 border-t border-[var(--hairline)] pt-3"
          >
            <div className="flex items-baseline gap-2">
              <span className="atelier-serif tabular text-3xl text-[var(--ink)]">{profile.avgRetentionPct}%</span>
              <span className="text-sm text-[var(--muted)]">Stability</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] tracking-[0.04em]">
              <span className="inline-flex items-center gap-2 text-[var(--ok)]">
                <span className="h-2 w-2 rounded-full bg-[var(--ok)]" aria-hidden />
                Due now {due.length}
              </span>
              <span className="inline-flex items-center gap-2 text-[var(--ochre)]">
                <span className="h-2 w-2 rounded-full bg-[var(--ochre)]" aria-hidden />
                Needs repair {needsRepair}
              </span>
            </div>
            <p className="basis-full font-mono text-[10px] tracking-[0.12em] text-[var(--muted)]">
              {ribbon.map((item) => `${item.label} ${item.value}`).join(" · ")}
            </p>
          </div>
          <div className="mt-2">
            <p className="font-mono text-[10px] tracking-[0.14em] text-[var(--muted)]">LAST FLIGHT TELEMETRY</p>
            <p className="tabular mt-1 break-words font-mono text-xs text-[var(--ink)]">{flightLine}</p>
          </div>
        </section>

        <section
          aria-labelledby="deltamu-review-heading"
          className="atelier-sheet flex min-h-0 min-w-0 flex-col gap-3 overflow-hidden p-4 sm:p-5"
        >
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">
            <p className="os-kicker text-[var(--muted)]">Prioritized ledger</p>
            <h1 id="deltamu-review-heading" className="atelier-serif mt-2 text-2xl tracking-tight text-[var(--ink)]">
              {due.length > 0
                ? `${due.length} ${due.length === 1 ? "concept" : "concepts"} ready for review`
                : "Memory Queue Caught Up"}
            </h1>
            {due.length > 0 ? (
              <p className="tabular mt-1 font-mono text-sm text-[var(--muted)]">
                Due now · {formatQueueMinutes(summary.sittingMinutes)}
              </p>
            ) : null}

            {summary.openSlipCount > 0 || due.length > 0 ? (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {summary.openSlipCount > 0 ? (
                  <Link
                    href="/session/slips"
                    className="inline-flex min-h-10 items-center px-1 text-xs font-medium text-[var(--accent)] underline underline-offset-4"
                  >
                    Repair slips
                  </Link>
                ) : null}
                {due.length > 0 ? (
                  <Link
                    href="/today"
                    className="inline-flex min-h-10 items-center px-1 text-xs font-medium text-[var(--ink)] underline underline-offset-4"
                  >
                    Today&rsquo;s Feed
                  </Link>
                ) : null}
              </div>
            ) : null}

            {due.length === 0 ? (
              <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                No mastered math concepts are decaying yet. Keep advancing in{" "}
                <Link href="/today" className="font-medium text-[var(--accent)] underline">
                  Today&rsquo;s Feed
                </Link>{" "}
                or run a{" "}
                <Link href="/session/quiz" className="font-medium text-[var(--accent)] underline">
                  Mixed Mastery Quiz
                </Link>
                .
              </p>
            ) : (
              <div className="mt-3 min-w-0">
                <ul className="min-w-0 space-y-3">
                  {ledger.filter((item) => item.needsRepair).map((item) => {
                    const slip = slips.find((entry) => entry.nodeId === item.node.id);
                    return (
                      <li key={item.node.id}>
                        <Link
                          href={`/session/${item.node.id}?mode=review`}
                          className="block min-w-0 border border-[color-mix(in_srgb,var(--ochre)_35%,transparent)] bg-[color-mix(in_srgb,var(--ochre)_8%,transparent)] p-4"
                        >
                          <span className="font-mono text-[11px] tracking-[0.08em] text-[var(--ochre)]">Needs repair</span>
                          <span className="mt-2 block break-words text-lg font-medium text-[var(--ink)]">{item.node.title}</span>
                          <span className="mt-1 block text-sm font-medium text-[var(--ochre)]">Start Repair →</span>
                          <span className="mt-2 block break-words text-sm text-[var(--ochre)]">
                            Needs Repair · Missed on Quiz
                            {slip ? (
                              <span className="mt-1 block italic text-[var(--ink)]">
                                <MathText text={slip.diagnosis} />
                              </span>
                            ) : null}
                          </span>
                          <span className="tabular mt-2 block font-mono text-xs text-[var(--muted)]">
                            Due now · {formatQueueMinutes(3)}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                <ul className="mt-2 min-w-0 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
                  {ledger.filter((item) => !item.needsRepair).map((item) => {
                    const retention = Math.round(item.retrievability * 100);
                    const dueClock = formatSpan(item.overdueDays * DAY_MS);
                    return (
                      <li key={item.node.id}>
                        <Link
                          href={`/session/${item.node.id}?mode=review`}
                          className="flex min-h-11 min-w-0 flex-wrap items-center justify-between gap-2 py-3"
                        >
                          <span className="flex min-w-0 items-center gap-3">
                            <span className="font-mono text-[11px] tracking-[0.08em] text-[var(--ok)]">Due</span>
                            <span className="min-w-0 break-words text-sm text-[var(--ink)]">{item.node.title}</span>
                          </span>
                          <span className="flex shrink-0 items-center gap-3">
                            <span className="tabular font-mono text-xs text-[var(--muted)]">{dueClock}</span>
                            <span className="tabular font-mono text-[11px] text-[var(--muted)]">{retention}%</span>
                            <span className="tabular font-mono text-xs text-[var(--muted)]">
                              Due now · {formatQueueMinutes(3)}
                            </span>
                            <span className="text-sm text-[var(--muted)]">Review →</span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {summary.upcomingReviews.length > 0 ? (
              <div className="mt-3 min-w-0">
                <h2 className="text-sm font-semibold text-[var(--ink)]">Upcoming</h2>
                <ul className="mt-2 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
                  {summary.upcomingReviews.map((item) => (
                    <li key={item.nodeId}>
                      <Link href={item.href} className="flex min-h-11 min-w-0 items-center justify-between gap-3 py-2.5">
                        <span className="min-w-0">
                          <span className="block break-words text-sm text-[var(--ink)]">{item.title}</span>
                          <span className="tabular mt-0.5 block font-mono text-xs text-[var(--muted)]">
                            Upcoming · {formatQueueMinutes(3)}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs font-medium text-[var(--accent)]">Practice early</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          <div className="shrink-0 border-t border-[var(--hairline)] pt-3">
            <Link
              href="/session/quiz"
              className="inline-flex min-h-11 w-full items-center justify-center bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-fg)] outline-none hover:bg-[var(--accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              Launch Flight →
            </Link>
            <p className="mt-2.5 text-center text-sm text-[var(--muted)]">
              Mixed Mastery Check · 5-Question Adaptive Flight
            </p>
            {flightHref && flightName ? (
              <div className="mt-4 text-center">
                <Link
                  href={flightHref}
                  className="inline-flex min-h-11 items-center text-sm font-medium text-[var(--accent)] underline underline-offset-4"
                >
                  {flightName}
                </Link>
              </div>
            ) : (
              <p className="mt-4 text-center text-sm text-[var(--muted)]">Fresh horizon · no reviews are decaying</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
