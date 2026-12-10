"use client";

import Link from "next/link";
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
const ATTRIBUTE_SHORT: Record<string, string> = {
  "algebraic-fluency": "Fluency",
  "analytical-speed": "Speed",
  "retention-stability": "FIRe Stability",
  "geometric-trig-insight": "Proof Rigor",
  "calculus-readiness": "Calculus Readiness",
};
const BADGE_SHORT: Record<string, string> = {
  "diagnostic-calibrated": "Diagnostic\nCalibrated",
  "foundations-cleared": "Tier I–IV\nCleared",
  "streak-orbit": "Orbit\nStreak",
  "fire-steward": "FIRe\nSteward",
  "slip-free": "Slip\nFree",
  "calculus-singularity": "Calculus\nSingularity",
};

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

function primaryLabel(task: TaskItem): string {
  const label = taskCta(task, true);
  if (label === "Enter Study Studio" || label === "Start Next") return `${label} →`;
  return label;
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
  const stageNode = featuredNode ?? frontier[0];
  const stageIndex = stageNode
    ? KNOWLEDGE_GRAPH.findIndex((node) => node.id === stageNode.id) + 1
    : 0;
  const prereqTotal = stageNode?.prerequisites.length ?? 0;
  const prereqMet = stageNode
    ? stageNode.prerequisites.filter((id) => state.mastery[id]?.status === "mastered").length
    : 0;
  const prereqNames = (stageNode?.prerequisites ?? [])
    .map((id) => getNode(id)?.title)
    .filter((title): title is string => Boolean(title))
    .slice(0, 2)
    .join(" · ");
  const prereqsVerified = prereqTotal === 0 || prereqMet === prereqTotal;
  const prereqLine = prereqsVerified
    ? `Prereqs verified${prereqNames ? ` · ${prereqNames}` : stageNode ? ` · ${DOMAIN_LABELS[stageNode.domain]}` : ""}`
    : `Prereqs ${prereqMet}/${prereqTotal}${prereqNames ? ` · ${prereqNames}` : ""}`;
  const highlightedBadges = [
    ...profile.badges.filter((badge) => badge.earned),
    ...profile.badges.filter((badge) => !badge.earned),
  ].slice(0, 3);
  const dueReviews = Math.max(0, summary.dueReviewCount - repairIds.length);
  const xpFilled = Math.round((profile.levelProgressPct / 100) * 10);
  const activeTier = profile.tierProgress.find((row) => row.state === "active")?.tier;
  const slipLabel =
    summary.openSlipCount === 1 ? "1 open slip" : `${summary.openSlipCount} open slips`;

  const mission = (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex min-w-0 flex-col gap-1.5">
        {stageNode ? (
          <p className="os-kicker text-[var(--accent)]">
            {`Sector ${String(stageNode.tier).padStart(2, "0")} · Node ${stageIndex}/${stats.totalNodes}`}
          </p>
        ) : (
          <p className="os-kicker text-[var(--accent)]">Priority mission</p>
        )}
        <h2 className="break-words font-display text-xl font-semibold leading-snug tracking-[-0.01em] text-[var(--ink)]">
          {featured?.title ?? "Queue is clear"}
        </h2>
        {featured ? (
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">{featured.badge}</p>
        ) : null}
      </div>
      <div className="flex min-w-0 items-center justify-center overflow-x-auto border border-[var(--border)] bg-[var(--bg)] px-3 py-6 sm:px-4">
        {stageNode ? (
          <MathText text={stageMath(stageNode)} className="text-sm text-[var(--ink)] sm:text-base" />
        ) : (
          <p className="text-sm text-[var(--muted)]">{featured?.subtitle}</p>
        )}
      </div>
      <div className="flex min-w-0 items-baseline justify-between gap-3 font-mono text-xs">
        <p className="min-w-0 truncate text-[var(--ok)]">{prereqLine}</p>
        {featured ? (
          <p className="tabular shrink-0 text-[var(--ink)]">+{featured.xpReward} XP</p>
        ) : null}
      </div>
    </div>
  );

  const ctaClass =
    "flex min-h-11 w-full items-center justify-center bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]";

  return (
    <div className="min-w-0 space-y-6">
      <div className="grid min-w-0 grid-cols-1 items-stretch gap-3 lg:min-h-[calc(100dvh-4.5rem)] lg:grid-cols-[minmax(0,30fr)_minmax(0,42fr)_minmax(0,28fr)]">
        <section className="os-panel order-1 flex min-w-0 flex-col justify-between gap-5 p-4 lg:order-2">
          <section aria-label="Daily math progress" className="os-frame os-frame-focal os-holo-top min-w-0 p-4">
            {repairFirst ? (
              <Link href="/session/slips" className="flex min-w-0 flex-col gap-4">
                {mission}
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="os-kicker w-fit border border-[var(--border)] px-2 py-0.5 text-[var(--ink)]">
                    Slip Repair
                  </span>
                  <h2 className="text-base font-semibold text-[var(--ink)]">Repair open slips</h2>
                  <p className="text-sm text-[var(--muted)]">Clear these slips before the next new topic.</p>
                  <p className="tabular font-mono text-[11px] text-[var(--muted)]">{formatQueueMinutes(5)}</p>
                </div>
                <span className={ctaClass}>Start Next →</span>
              </Link>
            ) : featured ? (
              <Link href={featured.href} className="flex min-w-0 flex-col gap-4">
                {mission}
                <span className={ctaClass}>{primaryLabel(featured)}</span>
              </Link>
            ) : (
              <p className="text-sm text-[var(--muted)]">Nothing is queued.</p>
            )}
          </section>

          <div className="flex min-w-0 flex-col gap-4">
            <div className="min-w-0">
              <p className="os-kicker text-[var(--muted)]">Tier I → Tier IX · Calculus Singularity</p>
              <ol
                className="mt-2 grid gap-1.5"
                style={{ gridTemplateColumns: "repeat(9, minmax(0, 1fr))" }}
              >
                {profile.tierProgress.map((row) => {
                  const nowTier = row.tier === activeTier;
                  const barClass =
                    row.tier === 9 && row.state !== "complete"
                      ? "border border-[var(--violet)] bg-transparent"
                      : row.state === "complete"
                        ? "bg-[var(--ok)]"
                        : row.state === "active"
                          ? "bg-[var(--accent-hover)]"
                          : "bg-[var(--border)]";
                  const labelClass =
                    row.tier === 9
                      ? "text-[var(--violet)]"
                      : nowTier
                        ? "text-[var(--ink)]"
                        : "text-[var(--muted)]";
                  return (
                    <li key={row.tier} className="flex min-w-0 flex-col items-center gap-1">
                      <span
                        className="font-mono text-[10px] leading-none text-[var(--accent)]"
                        aria-hidden={nowTier ? undefined : true}
                      >
                        {nowTier ? "NOW" : "\u00a0"}
                      </span>
                      <span className={`h-1.5 w-full ${barClass}`} />
                      <span className={`font-mono text-[10px] leading-none ${labelClass}`}>
                        {ROMAN[row.tier]}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="flex min-w-0 flex-col gap-2 border border-[var(--border)] bg-[var(--surface-2)] px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="os-kicker shrink-0 text-[var(--muted)]">14D Orbit Pulse</p>
              <div className="flex min-w-0 flex-wrap gap-1" aria-label="Last 14 days activity">
                {stats.last14Days.map((day, index) => {
                  const isToday = index === stats.last14Days.length - 1;
                  const tone = !day.active
                    ? "border border-[var(--border)] bg-transparent"
                    : isToday
                      ? "bg-[var(--accent-hover)]"
                      : "bg-[var(--cyan)]";
                  return (
                    <span
                      key={day.key}
                      title={`${day.key}: ${day.xp} XP`}
                      className={`h-2.5 w-2.5 shrink-0 ${tone}`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="os-panel order-2 flex min-w-0 flex-col justify-between gap-5 p-4 lg:order-1">
          <div className="flex min-w-0 flex-col gap-5">
            <div className="flex items-center gap-3">
              <OperativeMark />
              <div className="min-w-0">
                <p className="os-kicker text-[var(--cyan)]">
                  Operative // Lvl <span className="tabular">{profile.level}</span>
                </p>
                <p className="mt-1 font-display text-base font-semibold leading-tight text-[var(--ink)]">
                  {profile.rankTitle}
                </p>
              </div>
            </div>

            <div className="flex min-w-0 flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <p className="os-kicker text-[var(--muted)]">XP Progress</p>
                <p className="tabular font-mono text-xs text-[var(--ink)]">
                  {profile.xpIntoLevel} / {profile.xpForNextLevel}
                </p>
              </div>
              <div className="grid grid-cols-10 gap-1" aria-hidden>
                {Array.from({ length: 10 }, (_, index) => (
                  <span
                    key={index}
                    className={
                      index < xpFilled
                        ? "h-1 bg-[var(--accent-hover)]"
                        : "h-1 bg-[var(--border)]"
                    }
                  />
                ))}
              </div>
            </div>

            <div className="flex min-w-0 flex-col gap-3 border-t border-[var(--border)] pt-3">
              <p className="os-kicker text-[var(--muted)]">Mathematical Attributes</p>
              <ul className="flex flex-col gap-3">
                {profile.attributes.map((attribute) => (
                  <li key={attribute.id}>
                    <Link href="/character" className="block min-w-0">
                      <span className="flex items-baseline justify-between gap-2 text-xs text-[var(--ink)]">
                        <span className="truncate">{ATTRIBUTE_SHORT[attribute.id] ?? attribute.label}</span>
                        <span className="tabular font-mono">{attribute.value}</span>
                      </span>
                      <span className="mt-1.5 block h-0.5 bg-[var(--border)]">
                        <span
                          className="block h-full bg-[var(--accent-hover)]"
                          style={{ width: `${Math.max(0, Math.min(100, attribute.value))}%` }}
                        />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-3 border-t border-[var(--border)] pt-3">
            <p className="os-kicker text-[var(--muted)]">Mastery Badges</p>
            <ul className="grid grid-cols-3 gap-2">
              {highlightedBadges.map((badge, index) => (
                <li
                  key={badge.id}
                  title={badge.earned ? badge.detail : `Locked: ${badge.detail}`}
                  className="flex min-w-0 flex-col items-center gap-2 border border-[var(--border)] bg-[var(--surface-2)] px-1.5 py-2.5 text-center"
                >
                  <BadgeMark index={index} earned={badge.earned} />
                  <span className="whitespace-pre-line text-[11px] leading-[14px] text-[var(--ink)]">
                    {BADGE_SHORT[badge.id] ?? badge.label}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-label="Active directives" className="os-panel order-3 flex min-w-0 flex-col justify-between gap-5 p-4">
          <div className="flex min-w-0 flex-col gap-6">
            <div className="min-w-0">
              <h2 className="os-kicker text-[var(--muted)]">Directives</h2>
              <ul className="mt-3 divide-y divide-[var(--border)] border-y border-[var(--border)]">
                <li>
                  <Link href="/review" className="flex min-h-11 items-center gap-2.5 py-2">
                    <span className="os-kicker shrink-0 text-[var(--warn)]">[REQ]</span>
                    <span className="min-w-0 flex-1 truncate text-[13px] text-[var(--ink)]">
                      {repairIds.length === 0
                        ? "No quiz repairs queued"
                        : `Repair ${repairIds.length} quiz ${repairIds.length === 1 ? "miss" : "misses"}`}
                    </span>
                  </Link>
                </li>
                <li>
                  <Link href="/review" className="flex min-h-11 items-center gap-2.5 py-2">
                    <span className="os-kicker shrink-0 text-[var(--cyan)]">[DUE]</span>
                    <span className="min-w-0 flex-1 truncate text-[13px] text-[var(--ink)]">
                      {dueReviews === 0
                        ? "No FIRe reviews due"
                        : `FIRe stabilize ${dueReviews} ${dueReviews === 1 ? "topic" : "topics"}`}
                    </span>
                  </Link>
                </li>
                <li>
                  <Link href={featured?.href ?? "/map"} className="flex min-h-11 items-center gap-2.5 py-2">
                    <span className="os-kicker shrink-0 text-[var(--accent)]">[RDY]</span>
                    <span className="min-w-0 flex-1 truncate text-[13px] text-[var(--ink)]">
                      {featured ? `Next sitting · ${featured.badge}` : "Path is clear"}
                    </span>
                  </Link>
                </li>
              </ul>
            </div>

            <section aria-label="AI Mentor co-pilot" className="border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
              <p className="os-kicker text-[var(--violet)]">AI Mentor // Co-Pilot</p>
              <h3 className="mt-2 text-sm font-semibold text-[var(--ink)]">{briefing.headline}</h3>
              <p className="mt-1 line-clamp-3 text-[13px] leading-[19px] text-[var(--muted)]">{briefing.body}</p>
              <Link
                href={briefing.ctaHref}
                className="mt-3 inline-flex min-h-10 items-center text-xs font-medium text-[var(--violet)]"
              >
                {briefing.ctaLabel}
              </Link>
            </section>
          </div>

          <Link
            href="/map?view=universe"
            className="flex min-h-11 w-full items-center justify-center border border-[var(--border)] px-3 text-sm font-medium text-[var(--ink)] hover:border-[var(--accent)]"
          >
            Open Full Universe Map →
          </Link>
        </section>
      </div>

      <section className="min-w-0 space-y-4 border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="prep-title">Today&rsquo;s Feed</h2>
            <p className="tabular mt-1 text-sm text-[var(--muted)]">
              {stats.masteredCount === 0 && !state.diagnosticCompletedAt
                ? "Start with the 5-minute diagnostic to unlock your exact starting frontier."
                : `${stats.masteredCount}/${stats.totalNodes} mastered.`}
            </p>
            <p className="tabular mt-1 font-mono text-xs text-[var(--muted)]">
              {stats.masteredCount} / {stats.totalNodes}
            </p>
            <p className="mt-1 break-words text-sm text-[var(--muted)]">{formatCalculusReadiness(calcTrack)}</p>
          </div>
          <SyncStatus syncMode={syncMode} onRetry={() => void retrySync()} />
        </div>

        <section aria-label="Daily session" className="min-w-0 border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3">
          <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="min-w-0">
              <p className="os-kicker text-[var(--muted)]">XP</p>
              <p className="tabular mt-0.5 truncate font-mono text-sm font-semibold text-[var(--ink)]">
                <span>{summary.todayXp}</span>
                <span> / {summary.dailyGoalXp}</span>
              </p>
            </div>
            <div className="min-w-0">
              <p className="os-kicker text-[var(--muted)]">Queue</p>
              <p className="tabular mt-0.5 truncate font-mono text-sm font-semibold text-[var(--ink)]">
                {formatQueueMinutes(summary.queueMinutes)}
              </p>
            </div>
            <div className="min-w-0">
              <p className="os-kicker text-[var(--muted)]">Reviews</p>
              <p className="tabular mt-0.5 truncate font-mono text-sm font-semibold text-[var(--ink)]">
                {summary.dueReviewCount} due
              </p>
            </div>
            <div className="min-w-0">
              <p className="os-kicker text-[var(--muted)]">Slips</p>
              <p className="tabular mt-0.5 truncate font-mono text-sm font-semibold text-[var(--ink)]">
                {slipLabel}
              </p>
            </div>
          </div>
          {diagnosticQueued && summary.openSlipCount > 0 ? (
            <div className="mt-2.5 border-t border-[var(--border)] pt-2">
              <Link
                href="/session/slips"
                className="inline-flex min-h-10 items-center text-xs font-medium text-[var(--accent)] underline decoration-[var(--border)] underline-offset-4"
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

        <div>
          <p className="os-kicker text-[var(--muted)]">Daily XP goal</p>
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
                      : "tabular min-h-11 min-w-0 border border-[var(--border)] bg-[var(--surface-2)] text-center font-mono text-[11px] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
                  }
                >
                  {goal}
                </button>
              );
            })}
          </div>
          <div className="mt-3">
            <Link href="/diagnostic" className="inline-flex min-h-10 items-center text-xs text-[var(--muted)] hover:text-[var(--ink)]">
              {state.diagnosticCompletedAt ? "Retake Diagnostic" : "Take Diagnostic"}
            </Link>
          </div>
        </div>

        {repairFirst && featured ? (
          <Link
            href={featured.href}
            className="flex min-w-0 flex-col justify-between gap-3 border border-[var(--border)] bg-[var(--surface-2)] p-3 sm:flex-row sm:items-center"
          >
            <div className="min-w-0">
              <p className="os-kicker text-[var(--muted)]">{featured.badge}</p>
              <p className="mt-1 break-words text-sm font-semibold text-[var(--ink)]">{featured.title}</p>
            </div>
            <span className="inline-flex min-h-11 shrink-0 items-center border border-[var(--border)] px-3 text-sm text-[var(--ink)]">
              {taskCta(featured, false)}
            </span>
          </Link>
        ) : null}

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
                    className="flex min-w-0 flex-col justify-between gap-3 border border-[var(--border)] bg-[var(--surface-2)] p-3 sm:flex-row sm:items-center"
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
                    <span className="inline-flex min-h-11 shrink-0 items-center border border-[var(--border)] px-3 text-sm text-[var(--ink)]">
                      {taskCta(task, false)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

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
                  className="flex min-w-0 flex-col justify-between border border-[var(--border)] bg-[var(--surface-2)] p-4"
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
            <div className="mt-3 border border-[var(--border)] bg-[var(--surface-2)] p-5 text-sm text-[var(--ink)]">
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
      </section>

      <ScoreboardCard syncMode={syncMode} refreshKey={state.updatedAt} />
    </div>
  );
}

function SyncStatus({
  syncMode,
  onRetry,
}: {
  syncMode: "checking" | "local" | "cloud" | "syncing" | "error";
  onRetry: () => void;
}) {
  if (syncMode === "error") {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 font-mono text-[11px] text-[var(--muted)]">
          Sync paused
        </span>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-10 items-center border border-[var(--border)] bg-[var(--bg)] px-3.5 font-mono text-[11px] text-[var(--ink)] hover:border-[var(--accent)]"
        >
          Retry sync
        </button>
      </div>
    );
  }
  return (
    <span className="inline-flex items-center border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 font-mono text-[11px] text-[var(--muted)]">
      {syncMode === "cloud" || syncMode === "syncing"
        ? syncMode === "syncing"
          ? "Syncing…"
          : "Cloud synced"
        : "Saved on this device"}
    </span>
  );
}

function OperativeMark() {
  return (
    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-[var(--border)] bg-[var(--surface-2)]">
      <svg viewBox="0 0 36 36" className="h-9 w-9" aria-hidden>
        <polygon points="18,6 30,27 6,27" fill="none" stroke="var(--ink)" strokeWidth="1.5" />
        <line x1="11" x2="25" y1="22" y2="22" stroke="var(--cyan)" strokeWidth="2" />
      </svg>
    </span>
  );
}

function BadgeMark({ index, earned }: { index: number; earned: boolean }) {
  const stroke = earned
    ? index === 0
      ? "var(--ok)"
      : index === 1
        ? "var(--cyan)"
        : "var(--accent)"
    : "var(--muted)";
  return (
    <svg viewBox="0 0 28 28" className="h-7 w-7" aria-hidden>
      {index % 3 === 0 ? (
        <polygon
          points="14,3 24,8.5 24,19.5 14,25 4,19.5 4,8.5"
          fill="none"
          stroke={stroke}
          strokeWidth="1.5"
        />
      ) : index % 3 === 1 ? (
        <circle cx="14" cy="14" r="9.5" fill="none" stroke={stroke} strokeWidth="1.5" />
      ) : (
        <polyline
          points="7,17 14,10 21,17"
          fill="none"
          stroke={stroke}
          strokeWidth="1.5"
          strokeLinecap="square"
        />
      )}
    </svg>
  );
}
