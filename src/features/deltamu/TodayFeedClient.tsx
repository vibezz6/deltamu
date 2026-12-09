"use client";

import Link from "next/link";
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  Cloud,
  Compass,
  Flame,
  HardDrive,
  Network,
  Play,
  RefreshCw,
  Sparkles,
  Target,
} from "lucide-react";
import { DOMAIN_LABELS, getFrontierNodes, getNodeStatus, KNOWLEDGE_GRAPH } from "./graph";
import {
  buildTaskFeed,
  calculusTrackStats,
  formatCalculusReadiness,
  formatQueueMinutes,
  getDailyStats,
  summarizeDailyQueue,
  summarizeEventsAccuracy,
} from "./taskFeed";
import { ScoreboardCard } from "./ScoreboardCard";
import { useDeltaMuState } from "./useDeltaMuState";

const DAILY_XP_GOALS = [30, 50, 75, 100] as const;

export function TodayFeedClient() {
  const { state, ready, syncMode, retrySync, commitState } = useDeltaMuState();

  if (!ready) {
    return <div className="min-h-[80vh] min-w-0" aria-busy="true" />;
  }

  const now = Date.now();
  const stats = getDailyStats(state, now);
  const calculusReadiness = formatCalculusReadiness(calculusTrackStats(state));
  const tasks = buildTaskFeed(state, now);
  const summary = summarizeDailyQueue(state, now);
  const frontier = getFrontierNodes(state.mastery);
  const accuracy = summarizeEventsAccuracy(state.events);
  const goalPct = summary.xpProgressPct;
  const masteryPct = Math.round((stats.masteredCount / stats.totalNodes) * 100);
  const repairFirst = summary.focus === "slip-repair";
  const diagnosticQueued = tasks.some((task) => task.kind === "diagnostic");

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      {/* Compact Study Desk Masthead */}
      <section
        aria-label="Daily math progress"
        className="rounded-[var(--radius-lg)] border border-[var(--hairline)] border-t-2 border-t-[var(--accent)] bg-[var(--surface)] p-4 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="prep-meta">DeltaMu · Adaptive Math</p>
            <h1 className="prep-display mt-1.5">Today&rsquo;s Feed</h1>
            <p className="tabular mt-1.5 text-sm text-[var(--muted)]">
              {stats.masteredCount === 0 && !state.diagnosticCompletedAt
                ? "Start with the 5-minute diagnostic to unlock your exact starting frontier."
                : `${stats.masteredCount} of ${stats.totalNodes} mastered.`}
            </p>
            <p className="tabular mt-1 min-w-0 break-words text-sm leading-relaxed text-[var(--muted)]">
              {calculusReadiness}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {syncMode === "error" ? (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--bg)] px-3 py-1 font-mono text-[11px] text-[var(--muted)]">
                  <Cloud className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden />
                  <span>Sync paused</span>
                </span>
                <button
                  type="button"
                  onClick={() => void retrySync()}
                  className="inline-flex min-h-10 items-center rounded-full border border-[var(--hairline)] bg-[var(--bg)] px-3.5 font-mono text-[11px] text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
                >
                  Retry sync
                </button>
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--bg)] px-3 py-1 font-mono text-[11px] text-[var(--muted)]">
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

      {/* Live Daily Session Instrument Strip */}
      <section
        aria-label="Daily session"
        className="min-w-0 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-3"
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
        {(diagnosticQueued && summary.openSlipCount > 0) || summary.nextCheckpoint ? (
          <div className="mt-2.5 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 border-t border-[var(--hairline)] pt-2">
            {diagnosticQueued && summary.openSlipCount > 0 ? (
              <Link
                href="/session/slips"
                className="inline-flex min-h-10 max-w-full items-center text-xs font-medium text-[var(--accent)] underline decoration-[var(--hairline)] underline-offset-4 hover:text-[var(--ink)]"
              >
                Repair slips
              </Link>
            ) : null}
            {summary.nextCheckpoint ? (
              <Link
                href={summary.nextCheckpoint.href}
                className="tabular inline-flex min-h-10 items-center text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)] hover:underline"
              >
                {`Tier ${summary.nextCheckpoint.tier} checkpoint`}
              </Link>
            ) : null}
          </div>
        ) : null}
      </section>

      {/* #1 Next Action when Slip Repair takes priority */}
      {repairFirst ? (
        <Link
          href="/session/slips"
          className="group flex min-w-0 flex-col justify-between gap-4 rounded-[var(--radius-lg)] border border-[var(--accent)] bg-[var(--surface)] p-4 transition-colors hover:bg-[var(--bg)] sm:flex-row sm:items-center"
        >
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--ink)]">
                <RefreshCw className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden />
                <span>Slip Repair</span>
              </span>
              <span className="tabular font-mono text-[11px] text-[var(--muted)]">
                {formatQueueMinutes(5)}
              </span>
            </div>
            <h2 className="text-base font-semibold text-[var(--ink)]">Repair open slips</h2>
            <p className="text-sm text-[var(--muted)]">Clear these slips before the next new topic.</p>
          </div>
          <span className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors group-hover:bg-[var(--accent-hover)]">
            <Play className="h-3.5 w-3.5" aria-hidden />
            <span>Start Next</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </span>
        </Link>
      ) : null}

      {/* Task Feed */}
      <section aria-labelledby="task-feed-heading">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="task-feed-heading" className="prep-title">
            Up Next — Your Adaptive Queue
          </h2>
          <span className="tabular font-mono text-xs text-[var(--muted)]">
            {tasks.length} {tasks.length === 1 ? "task" : "tasks"}
          </span>
        </div>

        <div className="mt-3 space-y-2.5">
          {tasks.map((task, idx) => {
            const isTop = !repairFirst && idx === 0;
            const icon =
              task.kind === "diagnostic" ? (
                <Compass className="h-4 w-4 text-[var(--accent)]" aria-hidden />
              ) : task.kind === "review" ? (
                <RefreshCw className="h-4 w-4 text-[var(--accent)]" aria-hidden />
              ) : task.kind === "quiz" ? (
                <Brain className="h-4 w-4 text-[var(--ok)]" aria-hidden />
              ) : (
                <Sparkles className="h-4 w-4 text-[var(--accent)]" aria-hidden />
              );

            return (
              <Link
                key={task.id}
                href={task.href}
                className={
                  isTop
                    ? "group flex flex-col justify-between gap-4 rounded-[var(--radius-lg)] border border-[var(--accent)] bg-[var(--surface)] p-4 transition-colors hover:bg-[var(--bg)] sm:flex-row sm:items-center"
                    : "group flex flex-col justify-between gap-4 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--accent)] sm:flex-row sm:items-center"
                }
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="tabular inline-flex items-center gap-1 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--ink)]">
                      {icon}
                      <span>{task.badge}</span>
                    </span>
                    <span className="tabular font-mono text-[11px] text-[var(--muted)]">
                      ~{task.estMinutes} min · +{task.xpReward} XP
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-[var(--ink)]">
                    {task.title}
                  </h3>
                  <p className="tabular text-sm text-[var(--muted)]">{task.subtitle}</p>
                </div>

                <span
                  className={
                    isTop
                      ? "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors group-hover:bg-[var(--accent-hover)]"
                      : "inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-4 py-2 text-sm font-medium text-[var(--ink)] transition-colors group-hover:border-[var(--accent)]"
                  }
                >
                  <Play className="h-3.5 w-3.5" aria-hidden />
                  <span>{isTop ? "Start Next" : "Open"}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Mastery Telemetry & 14-Day Rhythm */}
      <section
        aria-label="Mastery telemetry and rhythm"
        className="rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-4 sm:p-6"
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="col-span-2 min-w-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-3.5 sm:col-span-1">
            <div className="flex items-center justify-between text-xs text-[var(--muted)]">
              <span>Daily XP</span>
              <Target className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden />
            </div>
            <p className="tabular mt-1.5 font-mono text-xl font-semibold text-[var(--ink)]">
              {stats.todayXp} <span className="text-xs font-normal text-[var(--muted)]">/ {stats.dailyGoalXp}</span>
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--hairline)]">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-all"
                style={{ width: `${goalPct}%` }}
              />
            </div>
            <p className="mt-2.5 text-[11px] leading-tight text-[var(--muted)]">Daily goal (XP/day)</p>
            <div
              role="radiogroup"
              aria-label="Daily XP goal"
              className="mt-1.5 grid w-full min-w-0 grid-cols-4 gap-1.5"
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
                        ? "tabular min-h-10 min-w-0 rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--surface)] px-0 text-center font-mono text-[11px] font-semibold text-[var(--ink)] outline-none focus-visible:shadow-[var(--focus-ring)]"
                        : "tabular min-h-10 min-w-0 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] px-0 text-center font-mono text-[11px] text-[var(--muted)] outline-none transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]"
                    }
                  >
                    {goal}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-3.5">
            <div className="flex items-center justify-between text-xs text-[var(--muted)]">
              <span>Graph Mastery</span>
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ok)]" aria-hidden />
            </div>
            <p className="tabular mt-1.5 font-mono text-xl font-semibold text-[var(--ink)]">
              {stats.masteredCount} <span className="text-xs font-normal text-[var(--muted)]">/ {stats.totalNodes}</span>
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--hairline)]">
              <div
                className="h-full rounded-full bg-[var(--ok)] transition-all"
                style={{ width: `${masteryPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-3.5">
            <div className="flex items-center justify-between text-xs text-[var(--muted)]">
              <span>Due Reviews</span>
              <RefreshCw className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden />
            </div>
            <p className="tabular mt-1.5 font-mono text-xl font-semibold text-[var(--ink)]">
              {stats.dueReviewCount}
            </p>
            <p className="mt-1 text-[11px] text-[var(--muted)]">
              {stats.dueReviewCount > 0 ? "FSRS queue ready" : "All caught up"}
            </p>
          </div>

          <div className="col-span-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--bg)] p-3.5 sm:col-span-1">
            <div className="flex items-center justify-between text-xs text-[var(--muted)]">
              <span>Active Streak</span>
              <Flame className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden />
            </div>
            <p className="tabular mt-1.5 font-mono text-xl font-semibold text-[var(--ink)]">
              {stats.streakDays}d
            </p>
            <p className="tabular mt-1 text-[11px] text-[var(--muted)]">
              {accuracy.attempts > 0 ? `${accuracy.accuracyPct}% acc (${accuracy.attempts} Qs)` : `${stats.totalXp} total XP`}
            </p>
          </div>
        </div>

        {/* 14-Day Activity Strip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
              14-Day Rhythm
            </span>
            <div className="flex items-center gap-1" aria-label="Last 14 days activity">
              {stats.last14Days.map((d) => (
                <span
                  key={d.key}
                  title={`${d.key}: ${d.xp} XP`}
                  className={
                    d.xp >= stats.dailyGoalXp
                      ? "h-3 w-3 rounded-[3px] bg-[var(--ok)]"
                      : d.active
                        ? "h-3 w-3 rounded-[3px] bg-[var(--accent)]"
                        : "h-3 w-3 rounded-[3px] border border-[var(--hairline)] bg-[var(--bg)]"
                  }
                />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <Link
              href="/map"
              className="inline-flex min-h-10 items-center gap-1.5 font-medium text-[var(--accent)] hover:underline"
            >
              <Network className="h-3.5 w-3.5" aria-hidden />
              <span>{`View ${KNOWLEDGE_GRAPH.length}-node Graph`}</span>
            </Link>
            <Link
              href="/diagnostic"
              className="inline-flex min-h-10 items-center gap-1.5 text-[var(--muted)] hover:text-[var(--ink)]"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden />
              <span>{state.diagnosticCompletedAt ? "Retake Diagnostic" : "Take Diagnostic"}</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Knowledge Frontier Preview */}
      <section aria-labelledby="frontier-heading">
        <h2 id="frontier-heading" className="prep-title">
          Knowledge Frontier ({frontier.length} unlocked)
        </h2>

        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {frontier.slice(0, 6).map((node) => {
            const status = getNodeStatus(node.id, state.mastery);
            const score = state.mastery[node.id]?.masteryScore ?? 0;
            return (
              <Link
                key={node.id}
                href={`/session/${node.id}`}
                className="flex flex-col justify-between rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--accent)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[var(--muted)]">
                    <span>Tier {node.tier} · {DOMAIN_LABELS[node.domain]}</span>
                    <span className="tabular text-[var(--accent)]">
                      {status === "learning" ? `${score}%` : "Ready"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-[var(--ink)]">
                    {node.title}
                  </p>
                </div>
                <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-[var(--hairline)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)]"
                    style={{ width: `${score}%` }}
                  />
                </div>
              </Link>
            );
          })}
        </div>

        {KNOWLEDGE_GRAPH.length > 0 && frontier.length === 0 ? (
          <div className="mt-3 rounded-[var(--radius)] border border-[var(--ok)] bg-[var(--surface)] p-5 text-sm text-[var(--ink)]">
            Every node in the Foundations graph is mastered! Keep skills sharp with{" "}
            <Link href="/session/quiz" className="font-semibold text-[var(--accent)] underline">
              Mixed Mastery Quizzes
            </Link>{" "}
            and <Link href="/review" className="font-semibold text-[var(--accent)] underline">Spaced Review</Link>.
          </div>
        ) : null}
      </section>

      {/* Head-to-Head Scoreboard */}
      <ScoreboardCard syncMode={syncMode} refreshKey={state.updatedAt} />
    </div>
  );
}
