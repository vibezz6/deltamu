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
  const [hoveredId, setHoveredId] = useState<string | null>(null);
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
    { label: "FIRe STABILITY", value: `${profile.avgRetentionPct}%`, tone: "text-[var(--accent)]", sub: null as string | null },
    { label: "DUE NOW", value: String(due.length), tone: "text-[var(--ink)]", sub: null as string | null },
    { label: "NEEDS REPAIR", value: String(needsRepair), tone: "text-[var(--warn)]", sub: null as string | null },
    { label: "RETENTION HORIZON", value: `${horizonDays}d`, tone: "text-[var(--ink)]", sub: `NEXT DECAY · ${nextDecay}` },
  ] as const;

  const defaultPreset: FlightPresetId = due.length > 0 ? "due" : slips.length > 0 ? "slips" : "mixed";
  const activePreset: FlightPresetId = selectedPreset ?? defaultPreset;
  const presets: Array<{ id: FlightPresetId; name: string; description: string; badge: string; href: string }> = [
    {
      id: "due",
      name: "Due Decay Sweep",
      description: "Decaying topics first",
      badge: `${due.length} due`,
      href: due.length >= 2 ? "/session/review" : due[0] ? `/session/${due[0].node.id}?mode=review` : "/session/quiz",
    },
    {
      id: "slips",
      name: "Slip Repair",
      description: "Open mistake slips",
      badge: `${slips.length} ${slips.length === 1 ? "slip" : "slips"}`,
      href: slips.length > 0 ? "/session/slips" : "/session/quiz",
    },
    { id: "mixed", name: "Mixed Mastery Check", description: "Adaptive interleaved flight", badge: "5 Qs", href: "/session/quiz" },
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
  const allMissionRows = [...missionRows, ...forecastRows].slice(0, 6);
  const highlightedId =
    (hoveredId && points.some((point) => point.id === hoveredId) ? hoveredId : null) ?? activeId;
  const showMissions = due.length > 0 || forecastRows.length > 0;

  const checklist = [
    { step: "1", name: "Calibrate Baseline", description: "Pin your starting stability", href: "/diagnostic" },
    { step: "2", name: "Advance Frontier", description: "Master a new concept", href: "/today" },
    { step: "3", name: "Mixed Mastery Check", description: "Calibrate mixed retention", href: "/session/quiz" },
  ];

  return (
    <div className="w-full min-w-0 space-y-3 pb-10">
      <section aria-label="FIRe retention horizon" className="min-w-0 shrink-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="os-kicker text-[var(--muted)]">Fire memory</p>
            <h2 className="atelier-serif mt-0.5 text-2xl tracking-tight text-[var(--ink)] sm:text-3xl">Retention Horizon</h2>
          </div>
          <p className="atelier-serif shrink-0 pt-1 text-right text-base italic text-[var(--muted)]">
            <MathText text="$R(t) = e^{-t/S}$" />
          </p>
        </div>

        <div
          role="region"
          aria-label="Mission telemetry"
          className="mt-2.5 grid grid-cols-2 gap-px border border-[var(--hairline)] md:grid-cols-4"
          style={{ backgroundColor: "var(--hairline)" }}
        >
          {ribbon.map((item) => (
            <div
              key={item.label}
              className="flex min-w-0 flex-col justify-between bg-[var(--surface)] px-3.5 py-2"
            >
              <div className="flex items-baseline justify-between gap-2">
                <p className="truncate font-mono text-[10px] tracking-[0.12em] text-[var(--muted)]">{item.label}</p>
                {item.sub ? (
                  <p className="hidden truncate font-mono text-[9px] tracking-[0.1em] text-[var(--muted)] xl:block">
                    {item.sub}
                  </p>
                ) : null}
              </div>
              <div className="mt-0.5 flex items-baseline justify-between gap-2">
                <p className={`tabular truncate font-mono text-lg font-medium ${item.tone}`}>{item.value}</p>
                {item.sub ? (
                  <p className="truncate font-mono text-[9px] tracking-[0.08em] text-[var(--muted)] xl:hidden">
                    {item.sub}
                  </p>
                ) : null}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-2.5 min-w-0 border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-2.5">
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
            onHoverChange={setHoveredId}
          />
        </div>
      </section>

      <section aria-labelledby="deltamu-review-heading" className="min-w-0 shrink-0 pt-1">
        <div className="min-w-0">
          <p className="os-kicker text-[var(--muted)]">Prioritized ledger</p>
          {due.length > 0 ? (
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h1 id="deltamu-review-heading" className="atelier-serif mt-0.5 min-w-0 text-xl tracking-tight text-[var(--ink)] sm:text-2xl">
                {`${due.length} ${due.length === 1 ? "concept" : "concepts"} ready for review`}
              </h1>
              <p className="tabular font-mono text-xs text-[var(--muted)]">
                Due now · {formatQueueMinutes(summary.sittingMinutes)}
              </p>
            </div>
          ) : (
            <>
              <h1 id="deltamu-review-heading" className="atelier-serif mt-0.5 text-xl tracking-tight text-[var(--ink)] sm:text-2xl">
                Memory Queue Caught Up
              </h1>
              <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                Fresh horizon · no reviews are decaying. No mastered math concepts are decaying yet.
              </p>
            </>
          )}
        </div>

        <div className="mt-2.5 grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-12">
          <section aria-label="Flight builder" className="min-w-0 border border-[var(--hairline)] bg-[var(--surface)] p-4 lg:col-span-4">
            <h2 className="font-mono text-[10px] tracking-[0.14em] text-[var(--muted)]">FLIGHT CONTROL</h2>
            <div role="radiogroup" aria-label="Flight presets" className="mt-2 flex min-w-0 flex-col gap-1.5">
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
                    <span className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                      <span className="break-words text-sm font-medium">{preset.name}</span>
                      <span className="tabular shrink-0 font-mono text-[11px]">{preset.badge}</span>
                    </span>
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
            <Link
              href={activePresetInfo.href}
              className="mt-2 inline-flex min-h-11 w-full items-center justify-center px-5 text-sm font-semibold text-[var(--accent-fg)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Launch Flight →
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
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
          </section>

          {showMissions ? (
            <section aria-label="Mission queue" className="min-w-0 border border-[var(--hairline)] bg-[var(--surface)] p-4 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
                <h2 className="font-mono text-[10px] tracking-[0.14em] text-[var(--muted)]">MISSION QUEUE</h2>
                {allMissionRows[0] ? (
                  <Link
                    href={`/session/${allMissionRows[0].id}?mode=review`}
                    className="inline-flex min-h-9 items-center justify-center bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                  >
                    {allMissionRows[0].repair ? "Start Next Repair →" : "Start Due Review →"}
                  </Link>
                ) : null}
              </div>
              <ul className="min-w-0 divide-y divide-[var(--hairline)] border-t border-[var(--hairline)]">
                {allMissionRows.map((row) => {
                  const pct = Math.round(row.projectedR * 100);
                  const highlighted = row.id === highlightedId;
                  return (
                    <li
                      key={row.id}
                      className="min-w-0 px-2"
                      style={highlighted ? { backgroundColor: "var(--surface-2)" } : undefined}
                    >
                      <Link
                        href={`/session/${row.id}?mode=review`}
                        className="flex min-h-11 min-w-0 items-center justify-between gap-3 py-2 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span
                              className="shrink-0 border border-[var(--hairline)] px-1.5 py-0.5 font-mono text-[10px] tracking-[0.1em]"
                              style={{ color: row.badgeColor }}
                            >
                              {row.badge}
                            </span>
                            <span className="min-w-0 break-words text-sm font-medium text-[var(--ink)]">{row.title}</span>
                          </span>
                          <span aria-hidden="true" className="relative mt-1 block h-1 min-w-0" style={{ backgroundColor: "var(--hairline)" }}>
                            <span
                              className="absolute inset-y-0 left-0"
                              style={{ width: `${Math.min(100, Math.max(0, row.projectedR * 100))}%`, backgroundColor: row.badgeColor }}
                            />
                            <span className="absolute inset-y-[-2px] left-[70%] w-px bg-[var(--ink)]" />
                          </span>
                          <span className="tabular mt-1 block font-mono text-[10px] text-[var(--muted)]">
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
                            <span className="mt-0.5 block break-words text-[11px] text-[var(--ochre)]">
                              Needs Repair · Missed on Quiz
                              {row.diagnosis ? (
                                <span className="mt-0.5 block break-words italic text-[var(--muted)]">
                                  <MathText text={row.diagnosis} />
                                </span>
                              ) : null}
                            </span>
                          ) : null}
                        </span>
                        <span className="shrink-0 text-xs font-medium text-[var(--accent)]">
                          {row.repair ? "Start Repair →" : "Review →"}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : (
            <section role="region" aria-label="Day-1 flight checklist" className="min-w-0 border border-[var(--hairline)] bg-[var(--surface)] p-4 lg:col-span-8">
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
          <div className="mt-6 min-w-0 border-t border-[var(--hairline)] pt-4">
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

        <div className="mt-6 flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-[var(--hairline)] pt-4 font-mono text-[11px] text-[var(--muted)]">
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
