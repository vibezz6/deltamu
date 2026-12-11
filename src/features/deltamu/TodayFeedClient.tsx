"use client";

import Link from "next/link";
import { MathText } from "@/features/stem/desk/StemMath";
import { TopicPreview } from "./CommandVisuals";
import { getFrontierNodes, getNode, KNOWLEDGE_GRAPH } from "./graph";
import { computeOperativeProfile } from "./operative";
import {
  buildTaskFeed,
  calculusTrackStats,
  formatCalculusReadiness,
  formatQueueMinutes,
  getDailyStats,
  summarizeDailyQueue,
} from "./taskFeed";
import type { KnowledgeNode, TaskItem } from "./types";
import { useDeltaMuState } from "./useDeltaMuState";

const DAILY_XP_GOALS = [30, 50, 75, 100] as const;
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"] as const;

function stageMath(node: KnowledgeNode): string {
  if (!node.formula) return node.idea;
  if (node.formula.includes("$")) return node.formula;
  return `$$${node.formula}$$`;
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

function queueKind(task: TaskItem): string {
  if (task.badge === "Needs Repair") return "Repair";
  if (task.kind === "review") return "Due Review";
  if (task.kind === "diagnostic") return "Diagnostic";
  return "Next";
}

function queueDot(task: TaskItem): string {
  if (task.badge === "Needs Repair") return "bg-[var(--ochre)]";
  if (task.kind === "review") return "bg-[var(--cyan)]";
  return "bg-[var(--ink)]";
}

function frontierQueue(
  tasks: TaskItem[],
  featured: TaskItem | undefined,
  primaryHref: string | undefined,
): TaskItem[] {
  const featuredIsHero = Boolean(featured && primaryHref === featured.href);
  const rest = tasks.filter((task) => !(featuredIsHero && task.id === featured?.id));
  const repair = rest.filter((task) => task.badge === "Needs Repair");
  const due = rest.filter((task) => task.kind === "review" && task.badge !== "Needs Repair");
  const next = rest.filter((task) => task.kind === "lesson" || task.kind === "diagnostic");
  return [...repair, ...due, ...next].slice(0, 3);
}

export function TodayFeedClient() {
  const { state, ready, syncMode, retrySync, commitState } = useDeltaMuState();
  const now = ready ? Date.now() : 0;

  if (!ready) {
    return <div className="min-h-[70vh] min-w-0" aria-busy="true" />;
  }

  const stats = getDailyStats(state, now);
  const calcTrack = calculusTrackStats(state);
  const tasks = buildTaskFeed(state, now);
  const summary = summarizeDailyQueue(state, now);
  const profile = computeOperativeProfile(state, now);
  const frontier = getFrontierNodes(state.mastery);
  const featured = tasks[0];
  const repairFirst = summary.focus === "slip-repair";
  const diagnosticQueued = tasks.some((task) => task.kind === "diagnostic");
  const featuredNode = featured?.nodeId ? getNode(featured.nodeId) : undefined;
  const stageNode = featuredNode ?? frontier[0];
  const primaryHref = repairFirst ? "/session/slips" : featured?.href;
  const queued = frontierQueue(tasks, featured, primaryHref);
  const tierPeers = stageNode ? KNOWLEDGE_GRAPH.filter((node) => node.tier === stageNode.tier) : [];
  const tierIndex = stageNode ? Math.max(1, tierPeers.findIndex((node) => node.id === stageNode.id) + 1) : 1;
  const romanTier = (ROMAN as readonly string[])[stageNode?.tier ?? 1] ?? "I";
  const placement = profile.masteredCount === 0 && !state.diagnosticCompletedAt;
  const eyebrow = placement
    ? "Placement Diagnostic"
    : `Active Mission · Tier ${romanTier} · § ${romanTier}.${tierIndex}`;
  const headline = stageNode?.title ?? featured?.title ?? "Queue is clear";
  const slipLabel = summary.openSlipCount === 1 ? "1 open slip" : `${summary.openSlipCount} open slips`;
  const masteredPct =
    stats.totalNodes > 0 ? Math.round((stats.masteredCount / stats.totalNodes) * 100) : 0;
  const ctaLabel = repairFirst || !featured ? "Start Next →" : primaryLabel(featured);

  return (
    <div className="min-w-0">
      <div className="grid min-w-0 items-stretch gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-5">
        <section
          aria-label="Daily math progress"
          className="atelier-sheet flex min-w-0 flex-col p-5 sm:p-6"
        >
          <p className="os-kicker text-[var(--muted)]">{eyebrow}</p>
          <h1 className="atelier-serif mt-2 text-3xl leading-[1.05] tracking-tight text-[var(--ink)] sm:text-4xl">
            {headline}
          </h1>
          {stageNode?.formula ? (
            <div className="mt-4 w-fit max-w-full overflow-x-auto border border-[var(--hairline)] bg-[var(--bg)] px-3 py-2">
              <MathText text={stageMath(stageNode)} className="max-w-full text-sm text-[var(--ink)]" />
            </div>
          ) : (
            <p className="mt-4 text-sm text-[var(--muted)]">{featured?.subtitle ?? "The queue is clear."}</p>
          )}
          {stageNode ? (
            <p className="mt-3 line-clamp-2 max-w-xl text-sm leading-relaxed text-[var(--muted)]">
              <MathText text={stageNode.idea} />
            </p>
          ) : null}
          {stageNode ? (
            <div className="mt-3 flex min-w-0 flex-1 items-center justify-center">
              <div className="w-full max-w-[420px]">
                <TopicPreview node={stageNode} plate />
              </div>
            </div>
          ) : null}
          <div className="mt-4">
            {primaryHref ? (
              <Link
                href={primaryHref}
                className="inline-flex min-h-11 flex-col items-start justify-center bg-[var(--accent)] px-5 py-2 text-[var(--accent-fg)]"
              >
                <span className="sr-only">{featured?.title ?? "Queue is clear"}</span>
                {repairFirst ? (
                  <span className="sr-only">
                    Slip Repair Repair open slips {formatQueueMinutes(5)}
                  </span>
                ) : null}
                {featured ? (
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em]">{featured.badge}</span>
                ) : null}
                <span className="text-sm font-semibold">{ctaLabel}</span>
              </Link>
            ) : (
              <p className="text-sm text-[var(--muted)]">Nothing is queued.</p>
            )}
          </div>
        </section>

        <aside className="atelier-sheet flex min-w-0 flex-col p-4 sm:p-5">
          <section aria-label="Frontier queue">
            <p className="os-kicker text-[var(--muted)]">Frontier Queue</p>
            <h2 className="prep-title mt-1">Today&rsquo;s Feed</h2>
            <h2 className="sr-only">Up Next</h2>
            <ul className="mt-2 border-t border-[var(--hairline)]">
              {queued.map((task) => (
                <li key={task.id}>
                  <Link href={task.href} className="flex min-h-11 items-center gap-2.5 py-1.5">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${queueDot(task)}`} aria-hidden />
                    <span className="min-w-0 flex-1 truncate text-sm text-[var(--ink)]">
                      <span className={task.badge === "Needs Repair" ? "text-[var(--warn)]" : undefined}>
                        {queueKind(task)}
                      </span>
                      <span className="text-[var(--muted)]">
                        {" "}
                        · {task.title.replace(/^Repair:\s*/, "")}
                      </span>
                    </span>
                    {task.badge === "Interleaved" ? (
                      <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent)]">
                        Interleaved
                      </span>
                    ) : null}
                    <span className="hidden shrink-0 font-mono text-[10px] text-[var(--muted)] sm:inline">
                      ~{task.estMinutes} min · +{task.xpReward} XP
                    </span>
                    <span className="shrink-0 text-xs font-medium text-[var(--ink)]">Open</span>
                  </Link>
                </li>
              ))}
            </ul>
            {queued.length === 0 ? (
              <p className="border-t border-[var(--hairline)] py-3 text-sm text-[var(--muted)]">Frontier is clear.</p>
            ) : null}
          </section>

          <div className="mt-auto space-y-3 pt-4">
            <div>
              <p className="font-mono text-[11px] text-[var(--muted)]">
                <span className="tabular text-[var(--ink)]">{stats.masteredCount}</span>
                <span> / {stats.totalNodes} mastered</span>
              </p>
              <p className="mt-1 break-words text-[11px] leading-snug text-[var(--muted)]">
                {formatCalculusReadiness(calcTrack)}
              </p>
              <div
                className="mt-1.5 h-1 w-full bg-[var(--hairline)]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={masteredPct}
                aria-label="Topics mastered"
              >
                <div className="h-full bg-[var(--ok)]" style={{ width: `${masteredPct}%` }} />
              </div>
            </div>

            <section aria-label="Daily session" className="space-y-1">
              <p className="font-mono text-[11px] text-[var(--muted)]">
                <span className="tabular text-[var(--ink)]">{summary.todayXp}</span>
                <span> / {summary.dailyGoalXp}</span>
                <span> · {formatQueueMinutes(summary.queueMinutes)}</span>
                <span> · {summary.dueReviewCount} due</span>
                <span> · {slipLabel}</span>
              </p>
              <div
                className="h-1 w-full bg-[var(--hairline)]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={summary.xpProgressPct}
                aria-label="Daily XP"
              >
                <div className="h-full bg-[var(--accent)]" style={{ width: `${summary.xpProgressPct}%` }} />
              </div>
              <div className="flex flex-wrap gap-x-3">
                {diagnosticQueued && summary.openSlipCount > 0 ? (
                  <Link
                    href="/session/slips"
                    className="inline-flex min-h-10 items-center text-xs font-medium text-[var(--accent)]"
                  >
                    Repair slips
                  </Link>
                ) : null}
                {summary.nextCheckpoint ? (
                  <Link
                    href={summary.nextCheckpoint.href}
                    className="inline-flex min-h-10 items-center text-xs font-medium text-[var(--muted)]"
                  >
                    {`Tier ${summary.nextCheckpoint.tier} checkpoint`}
                  </Link>
                ) : null}
              </div>
            </section>

            <div>
              <p className="os-kicker text-[var(--muted)]">Daily XP goal</p>
              <div role="radiogroup" aria-label="Daily XP goal" className="mt-1.5 grid w-full min-w-0 grid-cols-4 gap-1">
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
                          ? "tabular min-h-11 min-w-0 border border-[var(--accent)] bg-[var(--bg)] text-center font-mono text-[11px] font-semibold text-[var(--ink)]"
                          : "tabular min-h-11 min-w-0 border border-[var(--hairline)] bg-[var(--surface)] text-center font-mono text-[11px] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
                      }
                    >
                      {goal}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link
                href="/diagnostic"
                className="inline-flex min-h-10 items-center text-xs text-[var(--muted)] hover:text-[var(--ink)]"
              >
                {state.diagnosticCompletedAt ? "Retake Diagnostic" : "Take Diagnostic"}
              </Link>
              <SyncStatus syncMode={syncMode} onRetry={() => void retrySync()} />
            </div>

            <div className="flex min-w-0 flex-wrap gap-1.5">
              {profile.badges.map((badge) => (
                <span
                  key={badge.id}
                  className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted)]"
                >
                  {badge.label}
                </span>
              ))}
            </div>
          </div>
        </aside>
      </div>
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
        <span className="inline-flex items-center font-mono text-[11px] text-[var(--muted)]">Sync paused</span>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-10 items-center border border-[var(--hairline)] bg-[var(--bg)] px-3 font-mono text-[11px] text-[var(--ink)] hover:border-[var(--accent)]"
        >
          Retry sync
        </button>
      </div>
    );
  }
  return (
    <span className="inline-flex items-center font-mono text-[11px] text-[var(--muted)]">
      {syncMode === "cloud" || syncMode === "syncing"
        ? syncMode === "syncing"
          ? "Syncing…"
          : "Cloud synced"
        : "Saved on this device"}
    </span>
  );
}
