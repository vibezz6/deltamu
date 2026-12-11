"use client";

import { useState } from "react";
import Link from "next/link";
import { MathText } from "@/features/stem/desk/StemMath";
import { FireHorizon, projectRetention, type RetentionPoint } from "./FireHorizon";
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

type FlightPresetId = "due" | "slips" | "mixed";

export function ReviewQueueClient() {
  const { state, ready } = useDeltaMuState();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [forecastDays, setForecastDays] = useState(0);
  const [selectedPreset, setSelectedPreset] = useState<FlightPresetId | null>(null);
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

  const flightHref = due.length >= 2 ? "/session/review" : due[0] ? `/session/${due[0].node.id}?mode=review` : null;
  const flightName = due.length >= 2 ? "Start Interleaved Review" : due.length === 1 ? "Review Next" : null;

  const defaultPreset: FlightPresetId = due.length > 0 ? "due" : slips.length > 0 ? "slips" : "mixed";
  const activePreset: FlightPresetId = selectedPreset ?? defaultPreset;
  const presets: Array<{ id: FlightPresetId; name: string; description: string; href: string }> = [
    {
      id: "due",
      name: "Due Decay Sweep",
      description: "Decaying topics first",
      href: due.length >= 2 ? "/session/review" : due[0] ? `/session/${due[0].node.id}?mode=review` : "/session/quiz",
    },
    {
      id: "slips",
      name: "Slip Repair",
      description: "Open mistake slips",
      href: slips.length > 0 ? "/session/slips" : "/session/quiz",
    },
    { id: "mixed", name: "Mixed Mastery Check", description: "Adaptive interleaved flight", href: "/session/quiz" },
  ];
  const activePresetInfo = presets.find((preset) => preset.id === activePreset) ?? presets[2]!;
  const manifest =
    activePreset === "due"
      ? {
          minutes: due.length >= 2 ? 15 : due.length === 1 ? 3 : 15,
          questions: due.length >= 2 ? 5 : due.length === 1 ? 1 : 5,
          xp: due.length >= 2 ? 40 : due.length === 1 ? 8 : 40,
          recovery: `Re-anchors ${due.length} decaying topics`,
        }
      : activePreset === "slips"
        ? {
            minutes: Math.max(5, slips.length * 5),
            questions: Math.max(1, slips.length),
            xp: Math.max(1, slips.length) * 10,
            recovery: `Repairs ${slips.length} open slips`,
          }
        : {
            minutes: 10,
            questions: 5,
            xp: 40,
            recovery: "Calibrates mixed retention",
          };

  const pointById = new Map(points.map((point) => [point.id, point]));
  type MissionRow = {
    id: string;
    title: string;
    badge: string;
    badgeColor: string;
    projectedR: number;
    stabilityDays: number;
    dueNow: boolean;
    repair: boolean;
    diagnosis?: string;
  };
  const missionRows: MissionRow[] = due.map((item) => {
    const point = pointById.get(item.node.id);
    const projectedR = point ? projectRetention(point, forecastDays) : item.retrievability;
    const slip = item.needsRepair ? slips.find((entry) => entry.nodeId === item.node.id) : undefined;
    return {
      id: item.node.id,
      title: item.node.title,
      badge: item.needsRepair ? "REPAIR" : "DUE",
      badgeColor: item.needsRepair ? "var(--warn)" : "var(--ochre)",
      projectedR,
      stabilityDays: point?.stabilityDays ?? 1,
      dueNow: true,
      repair: item.needsRepair,
      diagnosis: slip?.diagnosis,
    };
  });
  const forecastRows: MissionRow[] = points
    .filter((point) => point.kind === "held" && projectRetention(point, forecastDays) < 0.7)
    .sort((a, b) => projectRetention(a, forecastDays) - projectRetention(b, forecastDays))
    .map((point) => ({
      id: point.id,
      title: point.title,
      badge: `AT RISK +${forecastDays}d`,
      badgeColor: "var(--ochre)",
      projectedR: projectRetention(point, forecastDays),
      stabilityDays: point.stabilityDays,
      dueNow: false,
      repair: false,
    }));
  const allMissionRows = [...missionRows, ...forecastRows].slice(0, 5);
  const showMissions = due.length > 0 || forecastRows.length > 0;

  const checklist = [
    { step: "1", name: "Calibrate Baseline", description: "Pin your starting stability", href: "/diagnostic" },
    { step: "2", name: "Advance Frontier", description: "Master a new concept", href: "/today" },
    { step: "3", name: "Mixed Mastery Check", description: "Calibrate mixed retention", href: "/session/quiz" },
  ];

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
                  ? "min-w-0 px-3 py-2 first:pl-0"
                  : "min-w-0 border-l border-[var(--hairline)] px-3 py-2"
              }
            >
              <p className="truncate font-mono text-[10px] tracking-[0.12em] text-[var(--muted)]">{item.label}</p>
              <p className={`tabular mt-0.5 truncate font-mono text-base ${item.tone}`}>{item.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-2.5 min-w-0">
          <FireHorizon
            compact
            points={points}
            modelStability={modelStability}
            masteredCount={profile.masteredCount}
            totalNodes={profile.totalNodes}
            selectedId={activeId}
            onSelect={setSelectedId}
            forecastDays={forecastDays}
            onForecastDaysChange={setForecastDays}
          />
        </div>
      </section>

      <section aria-labelledby="deltamu-review-heading" className="mt-3 min-w-0 shrink-0 border-t border-[var(--hairline)] pt-3">
        <div className="min-w-0">
          <p className="os-kicker text-[var(--muted)]">Prioritized ledger</p>
          {due.length > 0 ? (
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h1 id="deltamu-review-heading" className="atelier-serif mt-1 min-w-0 text-2xl tracking-tight text-[var(--ink)]">
                {`${due.length} ${due.length === 1 ? "concept" : "concepts"} ready for review`}
              </h1>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <p className="tabular font-mono text-sm text-[var(--muted)]">
                  Due now · {formatQueueMinutes(summary.sittingMinutes)}
                </p>
                {summary.openSlipCount > 0 ? (
                  <Link
                    href="/session/slips"
                    className="inline-flex min-h-11 items-center px-1 text-xs font-medium text-[var(--accent)] underline underline-offset-4"
                  >
                    Repair slips
                  </Link>
                ) : null}
                <Link
                  href="/today"
                  className="inline-flex min-h-11 items-center px-1 text-xs font-medium text-[var(--ink)] underline underline-offset-4"
                >
                  Today&rsquo;s Feed
                </Link>
              </div>
            </div>
          ) : (
            <>
              <h1 id="deltamu-review-heading" className="atelier-serif mt-1 text-2xl tracking-tight text-[var(--ink)]">
                Memory Queue Caught Up
              </h1>
              {summary.openSlipCount > 0 ? (
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <Link
                    href="/session/slips"
                    className="inline-flex min-h-11 items-center px-1 text-xs font-medium text-[var(--accent)] underline underline-offset-4"
                  >
                    Repair slips
                  </Link>
                </div>
              ) : null}
              <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                Fresh horizon · no reviews are decaying. No mastered math concepts are decaying yet.
              </p>
            </>
          )}
        </div>

        <div className="mt-3 grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6">
          <section aria-label="Flight builder" className="min-w-0">
            <h2 className="font-mono text-[10px] tracking-[0.14em] text-[var(--muted)]">FLIGHT CONTROL</h2>
            <div role="radiogroup" aria-label="Flight presets" className="mt-2 grid min-w-0 grid-cols-1 gap-1.5 sm:grid-cols-3">
              {presets.map((preset) => {
                const active = preset.id === activePreset;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelectedPreset(preset.id)}
                    className="min-h-11 min-w-0 px-3 py-2 text-left outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                    style={{
                      border: active ? "1px solid var(--accent)" : "1px solid var(--hairline)",
                      backgroundColor: active ? "var(--surface-2)" : "transparent",
                      color: active ? "var(--ink)" : "var(--muted)",
                    }}
                  >
                    <span className="block break-words text-sm font-medium">{preset.name}</span>
                    <span className="mt-0.5 block break-words text-[11px]">{preset.description}</span>
                  </button>
                );
              })}
            </div>
            <div
              role="region"
              aria-label="Flight manifest"
              aria-live="polite"
              className="tabular mt-2 flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1 border border-[var(--hairline)] px-3 py-2 font-mono text-[11px] text-[var(--muted)]"
            >
              <span>~{manifest.minutes} min</span>
              <span>{manifest.questions} Qs</span>
              <span>+{manifest.xp} XP</span>
              <span className="min-w-0 break-words text-[var(--ink)]">{manifest.recovery}</span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
              <Link
                href={activePresetInfo.href}
                className="inline-flex min-h-11 items-center justify-center px-5 text-sm font-semibold text-[var(--accent-fg)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                style={{ backgroundColor: "var(--accent)" }}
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
          </section>

          {showMissions ? (
            <section aria-label="Mission queue" className="min-w-0">
              <h2 className="font-mono text-[10px] tracking-[0.14em] text-[var(--muted)]">MISSION QUEUE</h2>
              <ul className="mt-2 min-w-0 divide-y divide-[var(--hairline)] lg:max-h-[198px] lg:overflow-y-auto lg:pr-1">
                {allMissionRows.map((row) => {
                  const pct = Math.round(row.projectedR * 100);
                  return (
                    <li key={row.id} className="min-w-0">
                      <Link
                        href={`/session/${row.id}?mode=review`}
                        className="flex min-h-11 min-w-0 items-start justify-between gap-3 py-2 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                            <span
                              className="shrink-0 border border-[var(--hairline)] px-1.5 py-0.5 font-mono text-[10px] tracking-[0.1em]"
                              style={{ color: row.badgeColor }}
                            >
                              {row.badge}
                            </span>
                            <span className="min-w-0 break-words text-sm font-medium text-[var(--ink)]">{row.title}</span>
                          </span>
                          <span aria-hidden="true" className="relative mt-1.5 block h-1.5 min-w-0" style={{ backgroundColor: "var(--hairline)" }}>
                            <span
                              className="absolute inset-y-0 left-0"
                              style={{ width: `${Math.min(100, Math.max(0, row.projectedR * 100))}%`, backgroundColor: row.badgeColor }}
                            />
                            <span className="absolute inset-y-[-2px] left-[70%] w-px bg-[var(--ink)]" />
                          </span>
                          <span className="tabular mt-1 block font-mono text-[11px] text-[var(--muted)]">
                            {row.dueNow ? (
                              <>
                                <span>Due now · {formatQueueMinutes(3)}</span>
                                {` · ${pct}% · S = ${row.stabilityDays.toFixed(1)}d`}
                              </>
                            ) : (
                              `Projected +${forecastDays}d · ${pct}% · S = ${row.stabilityDays.toFixed(1)}d`
                            )}
                          </span>
                          {row.repair ? (
                            <span className="mt-0.5 block break-words text-xs text-[var(--ochre)]">
                              Needs Repair · Missed on Quiz
                              {row.diagnosis ? (
                                <span className="mt-0.5 block break-words italic text-[var(--muted)]">
                                  <MathText text={row.diagnosis} />
                                </span>
                              ) : null}
                            </span>
                          ) : null}
                        </span>
                        <span className="shrink-0 pt-0.5 text-sm font-medium text-[var(--accent)]">
                          {row.repair ? "Start Repair →" : "Review →"}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : (
            <section aria-label="Day-1 flight checklist" className="min-w-0">
              <h2 className="font-mono text-[10px] tracking-[0.14em] text-[var(--muted)]">DAY-1 FLIGHT CHECKLIST</h2>
              <ul className="mt-2 min-w-0 divide-y divide-[var(--hairline)]">
                {checklist.map((item) => (
                  <li key={item.name} className="min-w-0">
                    <Link
                      href={item.href}
                      className="flex min-h-11 min-w-0 items-baseline justify-between gap-3 py-2 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                    >
                      <span className="min-w-0">
                        <span className="break-words text-sm font-medium text-[var(--ink)]">
                          {item.step}. {item.name}
                        </span>
                        <span className="mt-0.5 block break-words text-xs text-[var(--muted)]">{item.description}</span>
                      </span>
                      <span className="shrink-0 text-sm font-medium text-[var(--accent)]">Launch →</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {summary.upcomingReviews.length > 0 ? (
          <div className="mt-3 min-w-0 border-t border-[var(--hairline)] pt-2.5">
            <h2 className="text-sm font-semibold text-[var(--ink)]">Upcoming</h2>
            <ul className="mt-1.5 flex min-w-0 flex-wrap gap-x-6 gap-y-1">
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

        <div className="mt-2.5 flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-[var(--hairline)] pt-2.5 font-mono text-[11px] text-[var(--muted)]">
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
