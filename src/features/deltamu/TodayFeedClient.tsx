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
  const xpGoalOptions: number[] = (DAILY_XP_GOALS as readonly number[]).includes(state.dailyGoalXp)
    ? [...DAILY_XP_GOALS]
    : [30, 50, 75, state.dailyGoalXp];
  const heroMeta = featured
    ? `~${featured.estMinutes} min · +${featured.xpReward} XP`
    : `${formatQueueMinutes(summary.queueMinutes)}`;

  return (
    <div className="min-w-0">
      <div className="grid min-w-0 items-stretch gap-5 lg:grid-cols-[minmax(0,16fr)_minmax(0,10fr)]">
        <section
          aria-label="Daily math progress"
          className="flex min-w-0 flex-col border border-[var(--hairline)] bg-[var(--surface)] p-5 sm:p-7"
        >
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                repairFirst || featured?.badge === "Needs Repair"
                  ? "bg-[var(--ochre)]"
                  : featured?.kind === "review"
                    ? "bg-[var(--cyan)]"
                    : "bg-[var(--accent)]"
              }`}
              aria-hidden="true"
            />
            <p className="os-kicker text-[var(--muted)]">{eyebrow}</p>
          </div>
          <h1 className="atelier-serif mt-2 text-3xl leading-[1.06] tracking-tight text-[var(--ink)] sm:text-5xl">
            {headline}
          </h1>
          {stageNode?.formula ? (
            <div className="mt-4 w-fit max-w-full overflow-x-auto border-l-2 border-[var(--accent)] py-0.5 pl-4">
              <MathText text={stageMath(stageNode)} className="max-w-full text-sm text-[var(--ink)]" />
            </div>
          ) : (
            <p className="mt-3 text-sm text-[var(--muted)]">{featured?.subtitle ?? "The queue is clear."}</p>
          )}
          {stageNode ? (
            <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[var(--muted)]">
              <MathText text={stageNode.idea} />
            </p>
          ) : null}
          {stageNode ? (
            <div className="my-5 flex min-w-0 flex-1 items-center justify-center border-y border-[var(--hairline)] py-6">
              <div className="w-full max-w-[420px]">
                <TopicPreview node={stageNode} plate />
              </div>
            </div>
          ) : (
            <div className="flex-1" />
          )}
          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="min-w-0">
              <p className="tabular flex flex-wrap items-center gap-x-1.5 font-mono text-[11px] text-[var(--muted)]">
                {featured?.badge ? (
                  <>
                    <span>{featured.badge}</span>
                    <span aria-hidden="true">·</span>
                  </>
                ) : null}
                <span>{heroMeta}</span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              {stageNode ? (
                <Link
                  href={`/notebook?node=${stageNode.id}`}
                  className="inline-flex min-h-11 items-center text-xs font-medium text-[var(--muted)] underline-offset-4 hover:text-[var(--ink)] hover:underline"
                >
                  Open in Codex
                </Link>
              ) : null}
              {primaryHref ? (
                <Link
                  href={primaryHref}
                  className="inline-flex min-h-11 items-center justify-center bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                >
                  <span className="sr-only">
                    {featured ? `${featured.title} · ${featured.badge} ` : "Queue is clear "}
                  </span>
                  {repairFirst ? (
                    <span className="sr-only">
                      Slip Repair Repair open slips {formatQueueMinutes(5)}{" "}
                    </span>
                  ) : null}
                  <span>{ctaLabel}</span>
                </Link>
              ) : (
                <p className="text-sm text-[var(--muted)]">Nothing is queued.</p>
              )}
            </div>
          </div>
        </section>

        <aside className="flex min-w-0 flex-col border border-[var(--hairline)] bg-[var(--surface)] p-5 sm:p-6">
          <section aria-label="Frontier queue">
            <div className="flex items-baseline justify-between gap-2">
              <p className="os-kicker text-[var(--muted)]">Frontier Queue</p>
              <span className="tabular font-mono text-[11px] text-[var(--muted)]">
                {queued.length} {queued.length === 1 ? "task" : "tasks"} · {formatQueueMinutes(summary.queueMinutes)}
              </span>
            </div>
            <h2 className="prep-title mt-1">Today&rsquo;s Feed</h2>
            <h2 className="sr-only">Up Next</h2>
            <ul className="mt-3 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
              {queued.map((task) => (
                <li key={task.id}>
                  <Link
                    href={task.href}
                    className="group flex min-h-12 items-center gap-3 py-2.5 transition-colors hover:bg-[var(--bg)]/60"
                  >
                    <span className={`h-2 w-2 shrink-0 rounded-full ${queueDot(task)}`} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-[var(--ink)]">
                        {task.title.replace(/^Repair:\s*/, "")}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10px] leading-tight text-[var(--muted)]">
                        <span className={task.badge === "Needs Repair" ? "text-[var(--warn)]" : undefined}>
                          {queueKind(task)}
                        </span>
                        {task.badge === "Interleaved" ? (
                          <span className="uppercase tracking-[0.08em] text-[var(--accent)]">
                            Interleaved
                          </span>
                        ) : null}
                        <span>
                          · ~{task.estMinutes} min · +{task.xpReward} XP
                        </span>
                      </span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-[var(--muted)] transition-colors group-hover:text-[var(--ink)]">
                      <span>Open</span>
                      <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {queued.length === 0 ? (
              <p className="border-t border-[var(--hairline)] py-3 text-sm text-[var(--muted)]">Frontier is clear.</p>
            ) : null}
          </section>

          <div className="mt-auto space-y-4 pt-6">
            <section aria-label="Daily session" className="space-y-2 border-t border-[var(--hairline)] pt-4">
              <div className="flex items-baseline justify-between gap-2">
                <p className="os-kicker text-[var(--muted)]">Daily XP goal</p>
                <p className="font-mono text-[11px] text-[var(--muted)]">
                  <span className="tabular font-semibold text-[var(--ink)]">{summary.todayXp}</span>
                  <span> / {summary.dailyGoalXp}</span>
                  <span className="sr-only">
                    {" "}· {formatQueueMinutes(summary.queueMinutes)} · {summary.dueReviewCount} due · {slipLabel}
                  </span>
                </p>
              </div>
              <div
                className="h-1.5 w-full bg-[var(--hairline)]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={summary.xpProgressPct}
                aria-label="Daily XP"
              >
                <div className="h-full bg-[var(--accent)]" style={{ width: `${summary.xpProgressPct}%` }} />
              </div>
              <div role="radiogroup" aria-label="Daily XP goal" className="grid w-full min-w-0 grid-cols-4 gap-1.5 pt-1">
                {xpGoalOptions.map((goal) => {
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
                          ? "tabular min-h-11 min-w-0 border border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_10%,var(--surface))] text-center font-mono text-[11px] font-semibold text-[var(--accent)]"
                          : "tabular min-h-11 min-w-0 border border-[var(--hairline)] bg-[var(--surface)] text-center font-mono text-[11px] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
                      }
                    >
                      {goal}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 pt-0.5 font-mono text-[10px] text-[var(--muted)]">
                <span>{summary.dueReviewCount} due</span>
                <span>·</span>
                <span>{slipLabel}</span>
                {diagnosticQueued && summary.openSlipCount > 0 ? (
                  <Link
                    href="/session/slips"
                    className="inline-flex min-h-8 items-center font-sans text-xs font-medium text-[var(--accent)] hover:underline"
                  >
                    Repair slips
                  </Link>
                ) : null}
                {summary.nextCheckpoint ? (
                  <Link
                    href={summary.nextCheckpoint.href}
                    className="inline-flex min-h-8 items-center font-sans text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)]"
                  >
                    {`Tier ${summary.nextCheckpoint.tier} checkpoint`}
                  </Link>
                ) : null}
              </div>
            </section>

            <div className="space-y-1.5 border-t border-[var(--hairline)] pt-4">
              <div className="flex items-baseline justify-between gap-2">
                <p className="os-kicker text-[var(--muted)]">Calculus I readiness</p>
                <p className="font-mono text-[11px] text-[var(--muted)]">
                  <span className="tabular font-semibold text-[var(--ink)]">{stats.masteredCount}</span>
                  <span> / {stats.totalNodes} mastered</span>
                </p>
              </div>
              <div
                className="h-1.5 w-full bg-[var(--hairline)]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={masteredPct}
                aria-label="Topics mastered"
              >
                <div className="h-full bg-[var(--ok)]" style={{ width: `${masteredPct}%` }} />
              </div>
              <p className="break-words text-[11px] leading-snug text-[var(--muted)]">
                {formatCalculusReadiness(calcTrack)}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] pt-3">
              <Link
                href="/diagnostic"
                className="inline-flex min-h-9 items-center text-xs text-[var(--muted)] hover:text-[var(--ink)]"
              >
                {state.diagnosticCompletedAt ? "Retake Diagnostic" : "Take Diagnostic"}
              </Link>
              <SyncStatus syncMode={syncMode} onRetry={() => void retrySync()} />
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
