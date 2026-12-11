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
      <section aria-label="FIRe retention horizon" className="min-w-0 shrink-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="os-kicker text-[var(--muted)]">Fire memory</p>
            <h2 className="atelier-serif mt-1 text-2xl tracking-tight text-[var(--ink)] sm:text-3xl">Retention Horizon</h2>
          </div>
          <p className="atelier-serif shrink-0 pt-1 text-right text-base italic text-[var(--muted)]">
            <MathText text="$R(t) = e^{-t/S}$" />
          </p>
        </div>

        <div
          role="region"
          aria-label="Mission telemetry"
          className="mt-3 grid grid-cols-2 border-y border-[var(--hairline)] sm:grid-cols-3 lg:grid-cols-5"
        >
          {ribbon.map((item, index) => (
            <div
              key={item.label}
              className={
                index === 0
                  ? "min-w-0 px-3 py-2.5 first:pl-0"
                  : "min-w-0 border-l border-[var(--hairline)] px-3 py-2.5"
              }
            >
              <p className="truncate font-mono text-[10px] tracking-[0.12em] text-[var(--muted)]">{item.label}</p>
              <p className={`tabular mt-1 truncate font-mono text-base ${item.tone}`}>{item.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-3 min-w-0">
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
      </section>

      <section aria-labelledby="deltamu-review-heading" className="mt-4 min-w-0 shrink-0 border-t border-[var(--hairline)] pt-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="os-kicker text-[var(--muted)]">Prioritized ledger</p>
            <h1 id="deltamu-review-heading" className="atelier-serif mt-1 text-2xl tracking-tight text-[var(--ink)]">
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
              <div className="mt-1 flex flex-wrap items-center gap-2">
                {summary.openSlipCount > 0 ? (
                  <Link
                    href="/session/slips"
                    className="inline-flex min-h-11 items-center px-1 text-xs font-medium text-[var(--accent)] underline underline-offset-4"
                  >
                    Repair slips
                  </Link>
                ) : null}
                {due.length > 0 ? (
                  <Link
                    href="/today"
                    className="inline-flex min-h-11 items-center px-1 text-xs font-medium text-[var(--ink)] underline underline-offset-4"
                  >
                    Today&rsquo;s Feed
                  </Link>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1">
            <Link
              href="/session/quiz"
              className="inline-flex min-h-11 items-center justify-center bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-fg)] outline-none hover:bg-[var(--accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              Launch Flight →
            </Link>
            {flightHref && flightName ? (
              <Link
                href={flightHref}
                className="inline-flex min-h-11 items-center text-sm font-medium text-[var(--accent)] underline underline-offset-4"
              >
                {flightName}
              </Link>
            ) : null}
          </div>
        </div>

        {due.length === 0 ? (
          <p className="mt-3 border-t border-[var(--hairline)] pt-3 text-sm leading-relaxed text-[var(--muted)]">
            Fresh horizon · no reviews are decaying. No mastered math concepts are decaying yet. Keep advancing in{" "}
            <Link href="/today" className="inline-flex min-h-11 items-center font-medium text-[var(--accent)] underline">
              Today&rsquo;s Feed
            </Link>{" "}
            or run a{" "}
            <Link href="/session/quiz" className="inline-flex min-h-11 items-center font-medium text-[var(--accent)] underline">
              Mixed Mastery Quiz
            </Link>
            .
          </p>
        ) : (
          <ul className="mt-3 grid min-w-0 grid-cols-1 gap-y-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-y-0 lg:divide-x lg:divide-[var(--hairline)]">
            {ledger.map((item) => {
              const retention = Math.round(item.retrievability * 100);
              const dueClock = formatSpan(item.overdueDays * DAY_MS);
              const slip = item.needsRepair ? slips.find((entry) => entry.nodeId === item.node.id) : undefined;
              return (
                <li key={item.node.id} className="min-w-0 border-t border-[var(--hairline)] pt-3 first:border-t-0 first:pt-0 sm:[&:nth-child(2)]:border-t-0 sm:[&:nth-child(2)]:pt-0 lg:border-t-0 lg:pt-0 lg:first:border-t-0 lg:first:pt-0 lg:px-4 lg:first:pl-0 lg:last:pr-0">
                  <Link href={`/session/${item.node.id}?mode=review`} className="block min-h-11 min-w-0 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]">
                    <span className={`font-mono text-[10px] tracking-[0.12em] ${item.needsRepair ? "text-[var(--ochre)]" : "text-[var(--ok)]"}`}>
                      {item.needsRepair ? "Needs repair" : "Due"}
                    </span>
                    <span className="mt-1 block break-words text-base font-medium text-[var(--ink)]">{item.node.title}</span>
                    {item.needsRepair ? (
                      <span className="mt-1 block break-words text-sm text-[var(--ochre)]">
                        Needs Repair · Missed on Quiz
                        {slip ? (
                          <span className="mt-1 block break-words italic text-[var(--ink)]">
                            <MathText text={slip.diagnosis} />
                          </span>
                        ) : null}
                      </span>
                    ) : (
                      <span className="tabular mt-1 block font-mono text-xs text-[var(--muted)]">
                        {dueClock} · {retention}%
                      </span>
                    )}
                    <span className="tabular mt-1 block font-mono text-xs text-[var(--muted)]">
                      Due now · {formatQueueMinutes(3)}
                    </span>
                    <span className="mt-1 block text-sm font-medium text-[var(--accent)]">
                      {item.needsRepair ? "Start Repair →" : "Review →"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        {summary.upcomingReviews.length > 0 ? (
          <div className="mt-3 min-w-0 border-t border-[var(--hairline)] pt-3">
            <h2 className="text-sm font-semibold text-[var(--ink)]">Upcoming</h2>
            <ul className="mt-2 flex min-w-0 flex-wrap gap-x-6 gap-y-2">
              {summary.upcomingReviews.map((item) => (
                <li key={item.nodeId} className="min-w-0">
                  <Link href={item.href} className="inline-flex min-h-11 min-w-0 flex-wrap items-center gap-x-2 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]">
                    <span className="min-w-0 break-words text-sm text-[var(--ink)]">{item.title}</span>
                    <span className="tabular font-mono text-xs text-[var(--muted)]">Upcoming · {formatQueueMinutes(3)}</span>
                    <span className="text-xs font-medium text-[var(--accent)]">Practice early</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="mt-3 flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-[var(--hairline)] pt-3 font-mono text-[11px] text-[var(--muted)]">
          <p className="min-w-0 break-words">
            <span className="tracking-[0.14em]">LAST FLIGHT TELEMETRY</span>
            <span className="tabular text-[var(--ink)]"> · {flightLine}</span>
          </p>
          <p className="shrink-0">Mixed Mastery Check · 5-Question Adaptive Flight</p>
        </div>
      </section>
    </div>
  );
}
