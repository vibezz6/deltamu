"use client";

import Link from "next/link";
import { ArrowRight, Cloud, HardDrive, Play } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { DOMAIN_LABELS, getFrontierNodes, getNode, getNodeStatus, KNOWLEDGE_GRAPH } from "./graph";
import { generateMentorBriefing } from "./mentorEngine";
import { computeOperativeProfile } from "./operative";
import { ScoreboardCard } from "./ScoreboardCard";
import {
  buildTaskFeed,
  calculusTrackStats,
  formatCalculusReadiness,
  formatQueueMinutes,
  getDailyStats,
  getRecentQuizMissedNodeIds,
  summarizeDailyQueue,
} from "./taskFeed";
import type { KnowledgeNode, TaskItem } from "./types";
import { useDeltaMuState } from "./useDeltaMuState";

const DAILY_XP_GOALS = [30, 50, 75, 100] as const;
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"] as const;

function stageMath(node: KnowledgeNode): string {
  if (node.formula) return node.formula.includes("$") ? node.formula : `$${node.formula}$`;
  return node.idea;
}

function taskCta(task: TaskItem, primary: boolean): string {
  if (task.badge === "Needs Repair") return "Start Repair";
  if (!primary) return "Open";
  if (task.kind === "lesson") return "Enter Study Studio";
  return "Start Next";
}

export function TodayFeedClient() {
  const { state, ready, syncMode, retrySync, commitState } = useDeltaMuState();
  const now = ready ? Date.now() : 0;

  if (!ready) {
    return <div className="min-h-[80vh] min-w-0" aria-busy="true" />;
  }
  const stats = getDailyStats(state, now);
  const calcTrack = calculusTrackStats(state);
  const tasks = buildTaskFeed(state, now);
  const summary = summarizeDailyQueue(state, now);
  const profile = computeOperativeProfile(state, now);
  const briefing = generateMentorBriefing(state, now);
  const frontier = getFrontierNodes(state.mastery);
  const repairIds = getRecentQuizMissedNodeIds(state);
  const featured = tasks[0];
  const queued = tasks.slice(1);
  const repairFirst = summary.focus === "slip-repair";
  const diagnosticQueued = tasks.some((task) => task.kind === "diagnostic");
  const featuredNode = featured?.nodeId ? getNode(featured.nodeId) : undefined;
  const featuredIndex = featuredNode
    ? KNOWLEDGE_GRAPH.findIndex((node) => node.id === featuredNode.id) + 1
    : 0;
  const prereqMet = featuredNode
    ? featuredNode.prerequisites.filter((id) => state.mastery[id]?.status === "mastered").length
    : 0;
  const highlightedBadges = [
    ...profile.badges.filter((badge) => badge.earned),
    ...profile.badges.filter((badge) => !badge.earned),
  ].slice(0, 3);
  const dueReviews = Math.max(0, summary.dueReviewCount - repairIds.length);

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      <section
        aria-label="Daily math progress"
        className="os-frame os-holo-top min-w-0 p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--cyan)]">
              Command Center
            </p>
            <h1 className="prep-display mt-1.5">Today&rsquo;s Feed</h1>
            <p className="tabular mt-1.5 text-sm text-[var(--muted)]">
              {stats.masteredCount === 0 && !state.diagnosticCompletedAt
                ? "Start with the 5-minute diagnostic to unlock your exact starting frontier."
                : `${stats.masteredCount}/${stats.totalNodes} mastered.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {syncMode === "error" ? (
              <>
                <span className="inline-flex items-center gap-1.5 border border-[var(--hairline)] bg-[var(--sunken)] px-3 py-1 font-mono text-[11px] text-[var(--muted)]">
                  <Cloud className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden />
                  <span>Sync paused</span>
                </span>
                <button
                  type="button"
                  onClick={() => void retrySync()}
                  className="inline-flex min-h-10 items-center border border-[var(--hairline)] bg-[var(--bg)] px-3.5 font-mono text-[11px] text-[var(--ink)] hover:border-[var(--accent)]"
                >
                  Retry sync
                </button>
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5 border border-[var(--hairline)] bg-[var(--sunken)] px-3 py-1 font-mono text-[11px] text-[var(--muted)]">
                {syncMode === "cloud" || syncMode === "syncing" ? (
                  <>
                    <Cloud className="h-3.5 w-3.5 text-[var(--ok)]" aria-hidden />
                    <span>{syncMode === "syncing" ? "Syncing…" : "Cloud synced"}</span>
                  </>
                ) : (
                  <>
                    <HardDrive className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden />
                    <span>Saved on this device</span>
                  </>
                )}
              </span>
            )}
          </div>
        </div>
      </section>

      <section
        aria-label="Daily session"
        className="os-frame min-w-0 px-4 py-3"
      >
        <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">XP</p>
            <p className="tabular mt-0.5 truncate font-mono text-sm font-semibold text-[var(--ink)]">
              {summary.todayXp} / {summary.dailyGoalXp}
            </p>
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">Queue</p>
            <p className="tabular mt-0.5 truncate font-mono text-sm font-semibold text-[var(--ink)]">
              {formatQueueMinutes(summary.queueMinutes)}
            </p>
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">Reviews</p>
            <p className="tabular mt-0.5 truncate font-mono text-sm font-semibold text-[var(--ink)]">
              {summary.dueReviewCount} due
            </p>
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">Slips</p>
            <p className="tabular mt-0.5 truncate font-mono text-sm font-semibold text-[var(--ink)]">
              {summary.openSlipCount === 1 ? "1 open slip" : `${summary.openSlipCount} open slips`}
            </p>
          </div>
        </div>
        {diagnosticQueued && summary.openSlipCount > 0 ? (
          <div className="mt-2.5 border-t border-[var(--hairline)] pt-2">
            <Link
              href="/session/slips"
              className="inline-flex min-h-10 items-center text-xs font-medium text-[var(--accent)] underline decoration-[var(--hairline)] underline-offset-4"
            >
              Repair slips
            </Link>
          </div>
        ) : null}
        {summary.nextCheckpoint ? (
          <div className="mt-2">
            <Link
              href={summary.nextCheckpoint.href}
              className="tabular inline-flex min-h-10 items-center text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)] hover:underline"
            >
              {`Tier ${summary.nextCheckpoint.tier} checkpoint`}
            </Link>
          </div>
        ) : null}
      </section>

      <div className="grid min-w-0 gap-4 lg:grid-cols-12">
        <aside className="order-2 min-w-0 lg:order-1 lg:col-span-3">
          <section className="os-frame p-4">
            <div className="flex items-start gap-3">
              <OperativeMark />
              <div className="min-w-0">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--cyan)]">
                  OPERATIVE // LVL <span className="tabular">{profile.level}</span>
                </p>
                <p className="mt-1 text-sm font-semibold text-[var(--ink)]">{profile.rankTitle}</p>
              </div>
            </div>
            <p className="tabular mt-4 font-mono text-[11px] text-[var(--muted)]">
              {profile.xpIntoLevel} / {profile.xpForNextLevel} XP
            </p>
            <div className="mt-2 flex gap-0.5" aria-hidden>
              {Array.from({ length: 12 }, (_, index) => (
                <span
                  key={index}
                  className={
                    index < Math.round((profile.levelProgressPct / 100) * 12)
                      ? "h-1.5 flex-1 bg-[var(--cyan)]"
                      : "h-1.5 flex-1 bg-[var(--hairline)]"
                  }
                />
              ))}
            </div>
            <ul className="mt-4 space-y-2">
              {profile.attributes.map((attribute) => (
                <li key={attribute.id}>
                  <Link href="/character" className="block min-w-0">
                    <span className="flex items-baseline justify-between gap-2 text-[11px] text-[var(--muted)]">
                      <span className="truncate">{attribute.label}</span>
                      <span className="tabular text-[var(--cyan)]">{attribute.value}</span>
                    </span>
                    <span className="mt-1 block h-1 bg-[var(--hairline)]">
                      <span
                        className="block h-full bg-[var(--cyan)]"
                        style={{ width: `${Math.max(0, Math.min(100, attribute.value))}%` }}
                      />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <ul className="mt-4 flex flex-wrap gap-1.5">
              {highlightedBadges.map((badge) => (
                <li
                  key={badge.id}
                  title={badge.earned ? badge.detail : `Locked: ${badge.detail}`}
                  className={
                    badge.earned
                      ? "border border-[var(--ok)] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ok)]"
                      : "border border-[var(--hairline)] bg-[var(--sunken)] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted)]"
                  }
                >
                  {badge.label}
                </li>
              ))}
            </ul>
            <Link
              href="/character"
              className="mt-3 inline-flex min-h-10 items-center text-xs font-medium text-[var(--accent)]"
            >
              Open character
            </Link>
          </section>
        </aside>

        <div className="order-1 min-w-0 space-y-4 lg:order-2 lg:col-span-6">
          {repairFirst ? (
            <Link
              href="/session/slips"
              className="os-frame flex min-w-0 flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 space-y-1">
                <span className="inline-flex items-center border border-[var(--hairline)] px-2 py-0.5 font-mono text-[11px] text-[var(--ink)]">
                  Slip Repair
                </span>
                <h2 className="text-base font-semibold text-[var(--ink)]">Repair open slips</h2>
                <p className="text-sm text-[var(--muted)]">Clear these slips before the next new topic.</p>
                <p className="tabular font-mono text-[11px] text-[var(--muted)]">{formatQueueMinutes(5)}</p>
              </div>
              <span className="inline-flex min-h-11 shrink-0 items-center gap-2 bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-fg)]">
                <Play className="h-3.5 w-3.5" aria-hidden />
                <span>Start Next</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </span>
            </Link>
          ) : null}

          {featured ? (
            <Link
              href={featured.href}
              className="os-frame os-holo-top block min-w-0 p-4 sm:p-5"
            >
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--cyan)]">
                {featured.badge === "Needs Repair" ? "Featured repair" : "On your desk"}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span
                  className={
                    featured.badge === "Needs Repair"
                      ? "border border-[var(--warn)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--warn)]"
                      : "border border-[var(--hairline)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]"
                  }
                >
                  {featured.badge}
                </span>
                {featuredNode ? (
                  <span className="tabular font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--cyan)]">
                    {`SECTOR ${String(featuredNode.tier).padStart(2, "0")} · NODE ${featuredIndex}/${stats.totalNodes}`}
                  </span>
                ) : null}
              </div>
              <h2 className="mt-3 break-words text-xl font-semibold text-[var(--ink)]">{featured.title}</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">{featured.subtitle}</p>
              {featuredNode ? (
                <div className="mt-4 min-w-0 overflow-x-auto bg-[var(--sunken)] p-4">
                  <MathText text={stageMath(featuredNode)} className="text-sm text-[var(--ink)]" />
                  <p className="tabular mt-3 font-mono text-[11px] text-[var(--muted)]">
                    {prereqMet}/{featuredNode.prerequisites.length} prerequisites mastered ·{" "}
                    {DOMAIN_LABELS[featuredNode.domain]}
                  </p>
                </div>
              ) : null}
              <p className="tabular mt-3 font-mono text-xs text-[var(--muted)]">
                ~{featured.estMinutes} min · +{featured.xpReward} XP
              </p>
              <span className="mt-4 inline-flex min-h-11 items-center gap-2 bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-fg)]">
                <span>{taskCta(featured, !repairFirst)}</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </span>
            </Link>
          ) : null}

          <section className="os-frame min-w-0 p-4" aria-label="Tier progress">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
                Tier I → Tier IX · Calculus Singularity
              </h2>
              <p className="tabular font-mono text-xs text-[var(--ink)]">
                {stats.masteredCount} / {stats.totalNodes}
              </p>
            </div>
            <p className="tabular mt-2 min-w-0 break-words text-sm leading-relaxed text-[var(--muted)]">
              {formatCalculusReadiness(calcTrack)}
            </p>
            <ol
              className="mt-3 grid gap-1"
              style={{ gridTemplateColumns: "repeat(9, minmax(0, 1fr))" }}
            >
              {profile.tierProgress.map((row) => (
                <li
                  key={row.tier}
                  className={
                    row.tier === 9
                      ? "min-w-0 border border-[var(--violet)] px-0.5 py-1.5 text-center"
                      : row.state === "complete"
                        ? "min-w-0 border border-[var(--ok)] px-0.5 py-1.5 text-center"
                        : row.state === "active"
                          ? "min-w-0 border border-[var(--cyan)] px-0.5 py-1.5 text-center"
                          : "min-w-0 border border-[var(--hairline)] px-0.5 py-1.5 text-center"
                  }
                >
                  <p
                    className={
                      row.tier === 9
                        ? "font-mono text-[10px] text-[var(--violet)]"
                        : row.state === "complete"
                          ? "font-mono text-[10px] text-[var(--ok)]"
                          : row.state === "active"
                            ? "font-mono text-[10px] text-[var(--cyan)]"
                            : "font-mono text-[10px] text-[var(--muted)]"
                    }
                  >
                    {ROMAN[row.tier]}
                  </p>
                  <p className="mt-0.5 font-mono text-[9px] uppercase text-[var(--muted)]">
                    {row.state === "active" ? "NOW" : row.state === "complete" ? "OK" : "—"}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          <section className="os-frame min-w-0 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
                14D Orbit Pulse
              </h2>
              <p className="tabular font-mono text-[11px] text-[var(--muted)]">
                {stats.todayXp}
                <span> / {stats.dailyGoalXp}</span>
              </p>
            </div>
            <div
              className="mt-3 grid gap-1"
              style={{ gridTemplateColumns: "repeat(14, minmax(0, 1fr))" }}
              aria-label="Last 14 days activity"
            >
              {stats.last14Days.map((day) => (
                <span
                  key={day.key}
                  title={`${day.key}: ${day.xp} XP`}
                  className={
                    day.xp >= stats.dailyGoalXp
                      ? "aspect-square w-full bg-[var(--ok)]"
                      : day.active
                        ? "aspect-square w-full bg-[var(--accent)]"
                        : "aspect-square w-full border border-[var(--hairline)] bg-[var(--sunken)]"
                  }
                />
              ))}
            </div>
            <div className="mt-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                Daily XP goal
              </p>
              <div
                role="radiogroup"
                aria-label="Daily XP goal"
                className="mt-2 grid w-full min-w-0 grid-cols-4 gap-1.5"
              >
                {DAILY_XP_GOALS.map((goal) => {
                  const checked = state.dailyGoalXp === goal;
                  return (
                    <button
                      key={goal}
                      type="button"
                      role="radio"
                      aria-checked={checked}
                      onClick={() => {
                        if (state.dailyGoalXp === goal) return;
                        commitState({ ...state, dailyGoalXp: goal, updatedAt: Date.now() });
                      }}
                      className={
                        checked
                          ? "tabular min-h-11 min-w-0 border border-[var(--accent)] bg-[var(--surface)] text-center font-mono text-[11px] font-semibold text-[var(--ink)]"
                          : "tabular min-h-11 min-w-0 border border-[var(--hairline)] bg-[var(--sunken)] text-center font-mono text-[11px] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
                      }
                    >
                      {goal}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-3 text-xs">
              <Link href="/diagnostic" className="inline-flex min-h-10 items-center text-[var(--muted)] hover:text-[var(--ink)]">
                {state.diagnosticCompletedAt ? "Retake Diagnostic" : "Take Diagnostic"}
              </Link>
            </div>
          </section>

          <section aria-labelledby="task-feed-heading" className="min-w-0">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="task-feed-heading" className="prep-title">
                Up Next
              </h2>
              <span className="tabular font-mono text-xs text-[var(--muted)]">
                {queued.length} {queued.length === 1 ? "task" : "tasks"}
              </span>
            </div>
            <ul className="mt-3 space-y-2">
              {queued.map((task) => {
                const repair = task.badge === "Needs Repair";
                return (
                  <li key={task.id}>
                    <Link
                      href={task.href}
                      className={
                        repair
                          ? "flex min-w-0 flex-col justify-between gap-3 border border-[var(--hairline)] border-l-[var(--warn)] bg-[var(--surface)] p-3 sm:flex-row sm:items-center"
                          : "flex min-w-0 flex-col justify-between gap-3 border border-[var(--hairline)] bg-[var(--surface)] p-3 sm:flex-row sm:items-center"
                      }
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={
                              repair
                                ? "font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--warn)]"
                                : "font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]"
                            }
                          >
                            {task.badge}
                          </span>
                          {task.kind === "review" && !repair ? (
                            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ok)]">
                              FIRe
                            </span>
                          ) : null}
                          <span className="tabular font-mono text-[11px] text-[var(--muted)]">
                            ~{task.estMinutes} min · +{task.xpReward} XP
                          </span>
                        </div>
                        <p className="mt-1 break-words text-sm font-semibold text-[var(--ink)]">{task.title}</p>
                      </div>
                      <span className="inline-flex min-h-11 shrink-0 items-center border border-[var(--hairline)] px-3 text-sm text-[var(--ink)]">
                        {taskCta(task, false)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <aside className="order-3 min-w-0 space-y-4 lg:col-span-3">
          <section className="os-frame p-4" aria-label="Active directives">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
              Active Directives
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/review" className="flex min-h-10 items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-[var(--warn)]">[REQ]</span>
                  <span className="min-w-0 flex-1 text-[var(--ink)]">
                    {repairIds.length} open quiz repairs
                  </span>
                </Link>
              </li>
              <li>
                <Link href="/review" className="flex min-h-10 items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-[var(--ochre)]">[DUE]</span>
                  <span className="min-w-0 flex-1 text-[var(--ink)]">{dueReviews} FIRe reviews due</span>
                </Link>
              </li>
              <li>
                <Link href="/mentor" className="flex min-h-10 items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-[var(--cyan)]">[SLIPS]</span>
                  <span className="min-w-0 flex-1 text-[var(--ink)]">
                    {summary.openSlipCount} open Mentor slips
                  </span>
                </Link>
              </li>
            </ul>
          </section>

          <section className="os-frame p-4" aria-label="AI Mentor co-pilot">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--cyan)]">
              AI MENTOR // CO-PILOT
            </p>
            <h2 className="mt-2 text-sm font-semibold text-[var(--ink)]">{briefing.headline}</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">{briefing.body}</p>
            <div className="mt-3 flex flex-col gap-2">
              <Link
                href={briefing.ctaHref}
                className="inline-flex min-h-11 items-center justify-center bg-[var(--accent)] px-3 text-sm font-semibold text-[var(--accent-fg)]"
              >
                {briefing.ctaLabel}
              </Link>
              <Link
                href="/mentor"
                className="inline-flex min-h-11 items-center justify-center border border-[var(--hairline)] px-3 text-sm text-[var(--ink)]"
              >
                Open AI Mentor →
              </Link>
            </div>
          </section>

          <Link
            href="/map?view=universe"
            className="os-frame inline-flex min-h-11 w-full items-center justify-center px-3 text-sm font-semibold text-[var(--cyan)]"
          >
            Open Full Universe Map →
          </Link>
        </aside>
      </div>

      <ScoreboardCard syncMode={syncMode} refreshKey={state.updatedAt} />

      <section aria-labelledby="frontier-heading">
        <h2 id="frontier-heading" className="prep-title">
          Frontier Topics ({frontier.length} unlocked)
        </h2>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {frontier.slice(0, 6).map((node) => {
            const status = getNodeStatus(node.id, state.mastery);
            const score = state.mastery[node.id]?.masteryScore ?? 0;
            return (
              <Link
                key={node.id}
                href={`/session/${node.id}`}
                className="os-frame flex min-w-0 flex-col justify-between p-4"
              >
                <div>
                  <p className="font-mono text-[11px] text-[var(--muted)]">
                    Tier {node.tier} · {DOMAIN_LABELS[node.domain]}
                  </p>
                  <p className="mt-1.5 text-sm font-semibold text-[var(--ink)]">{node.title}</p>
                </div>
                <p className="tabular mt-3 font-mono text-[11px] text-[var(--cyan)]">
                  {status === "learning" ? `${score}%` : "Ready"}
                </p>
              </Link>
            );
          })}
        </div>
        {KNOWLEDGE_GRAPH.length > 0 && frontier.length === 0 ? (
          <div className="os-frame mt-3 p-5 text-sm text-[var(--ink)]">
            Every node in the Foundations graph is mastered. Keep skills sharp with{" "}
            <Link href="/session/quiz" className="font-semibold text-[var(--accent)] underline">
              Mixed Mastery Quizzes
            </Link>{" "}
            and{" "}
            <Link href="/review" className="font-semibold text-[var(--accent)] underline">
              Spaced Review
            </Link>
            .
          </div>
        ) : null}
      </section>
    </div>
  );
}

function OperativeMark() {
  return (
    <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0" aria-hidden>
      <polygon
        points="32,4 58,18 58,46 32,60 6,46 6,18"
        fill="none"
        stroke="var(--cyan)"
        strokeWidth="1.5"
      />
      <polygon
        points="32,16 46,24 46,40 32,48 18,40 18,24"
        fill="none"
        stroke="var(--cyan)"
        strokeWidth="1"
      />
      <circle cx="32" cy="32" r="3" fill="none" stroke="var(--cyan)" strokeWidth="1.5" />
    </svg>
  );
}
