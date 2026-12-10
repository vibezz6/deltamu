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

  return (
    <div className="mb-8 min-w-0 w-full space-y-4">
      <section aria-label="Mission telemetry" className="min-w-0 border border-[var(--hairline)] bg-[var(--surface)]">
        <dl className="grid grid-cols-2 xl:grid-cols-5">
          {ribbon.map((item) => (
            <div
              key={item.label}
              className="flex min-w-0 items-center justify-between gap-2 border-b border-r border-[var(--hairline)] px-3 py-2.5"
            >
              <dt className="min-w-0 font-mono text-[10px] tracking-[0.12em] text-[var(--muted)]">{item.label}</dt>
              <dd className={`tabular shrink-0 font-mono text-sm ${item.tone}`}>{item.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <section
          aria-labelledby="deltamu-review-heading"
          className="flex min-w-0 flex-col border border-[var(--hairline)] bg-[var(--surface)]"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--hairline)] px-4 py-3">
            <div className="min-w-0">
              <p className="font-mono text-[10px] tracking-[0.14em] text-[var(--muted)]">
                PRIORITY TRIAGE QUEUE · {String(due.length).padStart(2, "0")} ACTIVE
              </p>
              <h1 id="deltamu-review-heading" className="mt-1 text-2xl font-semibold tracking-tight text-[var(--ink)]">
                {due.length > 0
                  ? `${due.length} ${due.length === 1 ? "concept" : "concepts"} ready for review`
                  : "Memory Queue Caught Up"}
              </h1>
              {due.length > 0 ? (
                <p className="tabular mt-1 font-mono text-sm text-[var(--muted)]">
                  Due now · {formatQueueMinutes(summary.sittingMinutes)}
                </p>
              ) : null}
            </div>
            {due.length > 0 ? (
              <Link
                href={due.length >= 2 ? "/session/review" : `/session/${due[0]!.node.id}?mode=review`}
                className="inline-flex min-h-11 items-center bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-fg)]"
              >
                {due.length >= 2 ? "Start Interleaved Review" : "Review Next"}
              </Link>
            ) : null}
          </div>

          {summary.openSlipCount > 0 || due.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 border-b border-[var(--hairline)] px-4 py-2">
              {summary.openSlipCount > 0 ? (
                <Link
                  href="/session/slips"
                  className="inline-flex min-h-10 items-center border border-[var(--hairline)] px-3 text-xs font-medium text-[var(--accent)]"
                >
                  Repair slips
                </Link>
              ) : null}
              {due.length > 0 ? (
                <Link
                  href="/today"
                  className="inline-flex min-h-10 items-center border border-[var(--hairline)] px-3 text-xs font-medium text-[var(--ink)]"
                >
                  Today&rsquo;s Feed
                </Link>
              ) : null}
            </div>
          ) : null}

          {due.length === 0 ? (
            <p className="px-4 py-3 text-sm text-[var(--muted)]">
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
            <ul className="min-w-0">
              {due.map((item) => {
                const retention = Math.round(item.retrievability * 100);
                const slip = slips.find((entry) => entry.nodeId === item.node.id);
                const dueClock = formatSpan(item.overdueDays * DAY_MS);
                return (
                  <li key={item.node.id} className="border-b border-[var(--hairline)]">
                    <Link
                      href={`/session/${item.node.id}?mode=review`}
                      className={`grid min-w-0 grid-cols-1 gap-2 px-4 py-3 sm:grid-cols-12 sm:items-center ${
                        item.needsRepair ? "border-l-[3px] border-l-[var(--warn)]" : ""
                      }`}
                    >
                      <span
                        className={`font-mono text-[11px] font-semibold tracking-[0.08em] sm:col-span-2 ${
                          item.needsRepair ? "text-[var(--warn)]" : "text-[var(--cyan)]"
                        }`}
                      >
                        {item.needsRepair ? "[REPAIR]" : "[DUE]"}
                      </span>
                      <span className="min-w-0 break-words text-sm font-medium text-[var(--ink)] sm:col-span-4">
                        {item.node.title}
                      </span>
                      <span className="flex min-w-0 flex-wrap items-center gap-2 sm:col-span-4">
                        <span className="tabular font-mono text-xs text-[var(--cyan)]">{dueClock}</span>
                        <span className="h-1 w-14 bg-[var(--surface-2)]" aria-hidden>
                          <span
                            className={`block h-full ${item.needsRepair ? "bg-[var(--warn)]" : "bg-[var(--cyan)]"}`}
                            style={{ width: `${retention}%` }}
                          />
                        </span>
                        <span className="tabular font-mono text-[11px] text-[var(--muted)]">{retention}%</span>
                        <span className="tabular font-mono text-xs text-[var(--muted)]">
                          Due now · {formatQueueMinutes(3)}
                        </span>
                      </span>
                      <span className="text-sm sm:col-span-2 sm:text-right">
                        {item.needsRepair ? (
                          <>
                            <span className="sr-only">Start Repair → </span>
                            <span className="font-medium text-[var(--warn)]">Enter Repair Studio →</span>
                          </>
                        ) : (
                          <span className="font-medium text-[var(--muted)]">Review →</span>
                        )}
                      </span>
                      {item.needsRepair ? (
                        <span className="min-w-0 break-words font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--warn)] sm:col-span-12">
                          Needs Repair · Missed on Quiz
                          {slip ? (
                            <span className="mt-1 block normal-case tracking-normal">
                              <MathText text={slip.diagnosis} />
                            </span>
                          ) : null}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          {summary.upcomingReviews.length > 0 ? (
            <div className="min-w-0 px-4 py-3">
              <h2 className="text-sm font-semibold text-[var(--ink)]">Upcoming</h2>
              <ul className="mt-2 space-y-2">
                {summary.upcomingReviews.map((item) => (
                  <li key={item.nodeId}>
                    <Link
                      href={item.href}
                      className="flex min-w-0 items-center justify-between gap-3 border border-[var(--hairline)] px-3 py-2.5"
                    >
                      <span className="min-w-0">
                        <span className="block break-words text-sm font-semibold text-[var(--ink)]">{item.title}</span>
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

          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] bg-[var(--sunken)] px-4 py-3">
            <div className="min-w-0">
              <p className="font-mono text-[11px] tracking-[0.12em] text-[var(--ink)]">MIXED MASTERY CHECK</p>
              <p className="mt-0.5 text-xs text-[var(--muted)]">5-Question Adaptive Flight</p>
            </div>
            <Link
              href="/session/quiz"
              className="inline-flex min-h-11 items-center bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-fg)]"
            >
              Launch Flight →
            </Link>
          </div>
        </section>

        <section aria-label="FIRe retention horizon" className="min-w-0 border border-[var(--hairline)] bg-[var(--surface)] p-4">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-mono text-[11px] tracking-[0.14em] text-[var(--ink)]">RETENTION HORIZON</h2>
            <p className="font-mono text-[10px] text-[var(--muted)]">
              Ebbinghaus model <MathText text="$R(t)=e^{-t/S}$" />
            </p>
          </div>
          <div className="border border-[var(--hairline)] bg-[var(--sunken)] p-2">
            <FireHorizon
              points={points}
              modelStability={modelStability}
              masteredCount={profile.masteredCount}
              totalNodes={profile.totalNodes}
              selectedId={activeId}
              onSelect={setSelectedId}
            />
          </div>
          <div className="mt-3 border-t border-[var(--hairline)] pt-3">
            <p className="font-mono text-[10px] tracking-[0.14em] text-[var(--muted)]">LAST FLIGHT TELEMETRY</p>
            <p className="tabular mt-1 break-words font-mono text-xs text-[var(--ink)]">{flightLine}</p>
          </div>
        </section>
      </div>
    </div>
  );
}
