"use client";

import Link from "next/link";
import { MathText } from "@/features/stem/desk/StemMath";
import {
  ConstellationPreview,
  OperativeCrestMark,
  TierSingularity,
  TopicPreview,
} from "./CommandVisuals";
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
import type { DeltaMuState, KnowledgeNode, TaskItem } from "./types";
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

function primaryLabel(task: TaskItem): string {
  const label = taskCta(task, true);
  if (label === "Enter Study Studio" || label === "Start Next") return `${label} →`;
  return label;
}

function clusterTones(
  stageId: string | undefined,
  mastery: DeltaMuState["mastery"],
): Array<"mastered" | "active" | "upcoming"> {
  const index = stageId ? KNOWLEDGE_GRAPH.findIndex((node) => node.id === stageId) : 0;
  const origin = Math.max(0, index);
  const start = Math.max(0, Math.min(origin - 2, Math.max(0, KNOWLEDGE_GRAPH.length - 5)));
  return KNOWLEDGE_GRAPH.slice(start, start + 5).map((node) => {
    if (node.id === stageId) return "active";
    if (getNodeStatus(node.id, mastery) === "mastered") return "mastered";
    return "upcoming";
  });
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
  const stageIndex = stageNode ? KNOWLEDGE_GRAPH.findIndex((node) => node.id === stageNode.id) + 1 : 0;
  const prereqNodes = (stageNode?.prerequisites ?? [])
    .map((id) => getNode(id))
    .filter((node): node is KnowledgeNode => Boolean(node))
    .slice(0, 2);
  const xpFilled = Math.round((profile.levelProgressPct / 100) * 8);
  const activeTier = profile.tierProgress.find((row) => row.state === "active")?.tier;
  const slipLabel = summary.openSlipCount === 1 ? "1 open slip" : `${summary.openSlipCount} open slips`;
  const dueReviews = Math.max(0, summary.dueReviewCount - repairIds.length);
  const repairTask = tasks.find((task) => task.badge === "Needs Repair");
  const dueTask = tasks.find((task) => task.kind === "review" && task.badge !== "Needs Repair");
  const conceptHref = stageNode ? `/session/${stageNode.id}` : "/diagnostic";
  const primaryHref = repairFirst ? "/session/slips" : featured?.href;
  const sector = String(stageNode?.tier ?? 1).padStart(2, "0");
  const missionKicker = stageNode
    ? diagnosticQueued
      ? `Sector ${sector} · Node ${stageIndex}/${stats.totalNodes} — Day 1 calibration`
      : `Sector ${sector} · Node ${stageIndex}/${stats.totalNodes} — Active frontier mission`
    : "Priority mission";

  const dueLabel =
    dueReviews === 0 ? "No FIRe reviews due" : `FIRe stabilize ${dueReviews} ${dueReviews === 1 ? "topic" : "topics"}`;
  const directives = [
    {
      code: "REQ",
      tone: "text-[var(--warn)]",
      href: repairTask?.href ?? (summary.openSlipCount > 0 ? "/session/slips" : "/review"),
      label: repairTask
        ? repairTask.title
        : summary.openSlipCount > 0
          ? `Repair ${summary.openSlipCount} open ${summary.openSlipCount === 1 ? "slip" : "slips"}`
          : "No quiz repairs queued",
    },
    {
      code: "DUE",
      tone: "text-[var(--cyan)]",
      href: dueTask?.href ?? "/review",
      label: dueTask && !/^start\b/i.test(dueTask.title) ? dueTask.title : dueLabel,
    },
    {
      code: "RDY",
      tone: "text-[var(--accent)]",
      href: featured?.href ?? "/map",
      label: featured ? `Next sitting · ${featured.badge}` : "Path is clear",
    },
  ];

  const missionLead = (
    <div className="flex min-w-0 flex-col gap-1">
      <p className="os-kicker text-[var(--violet)]">{missionKicker}</p>
      <h2 className="break-words font-display text-xl font-semibold leading-snug tracking-[-0.02em] text-[var(--ink)] sm:text-2xl">
        {featured?.title ?? "Queue is clear"}
      </h2>
    </div>
  );

  const missionStage = (
    <>
      <div className="flex min-h-[210px] min-w-0 items-center gap-3 border border-[var(--hairline)] bg-[var(--bg)] px-3 py-6 sm:gap-5 sm:px-5">
        <div className="min-w-0 flex-1">
          {stageNode ? (
            stageNode.formula ? (
              <div className="min-w-0 overflow-x-auto">
                <MathText text={stageMath(stageNode)} className="text-lg text-[var(--ink)] sm:text-2xl" />
              </div>
            ) : (
              <div className="max-w-[40ch] text-base leading-relaxed text-[var(--ink)] sm:text-lg">
                <MathText text={stageMath(stageNode)} />
              </div>
            )
          ) : (
            <p className="text-sm text-[var(--muted)]">{featured?.subtitle}</p>
          )}
          {stageNode ? (
            <p className="mt-2 truncate font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
              {DOMAIN_LABELS[stageNode.domain]} · Tier {(ROMAN as readonly string[])[stageNode.tier] ?? stageNode.tier}
            </p>
          ) : null}
        </div>
        {stageNode ? <TopicPreview node={stageNode} /> : null}
      </div>
      <div className="flex min-w-0 flex-wrap gap-1.5">
        {prereqNodes.length > 0 ? (
          prereqNodes.map((node) => {
            const met = state.mastery[node.id]?.status === "mastered";
            return (
              <span
                key={node.id}
                className={
                  met
                    ? "border border-[var(--hairline)] bg-[var(--surface)] px-2 py-1 font-mono text-[10px] text-[var(--cyan)]"
                    : "border border-[var(--hairline)] bg-[var(--surface)] px-2 py-1 font-mono text-[10px] text-[var(--muted)]"
                }
              >
                {met ? "✓ " : ""}
                {node.shortTitle}
              </span>
            );
          })
        ) : (
          <span className="border border-[var(--hairline)] bg-[var(--surface)] px-2 py-1 font-mono text-[10px] text-[var(--cyan)]">
            {stageNode ? `✓ ${DOMAIN_LABELS[stageNode.domain]}` : "Frontier open"}
          </span>
        )}
        {featured ? (
          <span className="border border-[var(--hairline)] bg-[var(--surface)] px-2 py-1 font-mono text-[10px] tabular-nums text-[var(--muted)]">
            +{featured.xpReward} XP
          </span>
        ) : null}
        {featured ? (
          <span className="border border-[var(--hairline)] bg-[var(--surface)] px-2 py-1 font-mono text-[10px] tabular-nums text-[var(--muted)]">
            ~{featured.estMinutes} min
          </span>
        ) : null}
      </div>
    </>
  );

  const repairCopy = repairFirst ? (
        <div className="flex min-w-0 flex-col gap-1">
          <span className="os-kicker w-fit border border-[var(--hairline)] px-2 py-0.5 text-[var(--ink)]">
            Slip Repair
          </span>
          <p className="text-sm font-semibold text-[var(--ink)]">Repair open slips</p>
          <p className="font-mono text-[11px] text-[var(--muted)]">{formatQueueMinutes(5)}</p>
        </div>
      ) : null;

  const ctaClass =
    "inline-flex min-h-11 w-fit items-center bg-[var(--accent)] px-5 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]";

  return (
    <div className="min-w-0 space-y-4">
      <section
        aria-label="Operative telemetry"
        className="os-frame flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2"
      >
        <div className="flex min-w-0 items-center gap-2">
          <OperativeCrestMark />
          <p className="min-w-0 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink)]">
            LVL <span className="tabular">{profile.level}</span>
            <span className="text-[var(--muted)]"> · </span>
            {profile.rankTitle}
          </p>
        </div>
        <div className="flex min-w-[9rem] flex-1 basis-40 items-center gap-2">
          <p className="shrink-0 font-mono text-[10px] tabular-nums text-[var(--muted)]">
            {profile.xpIntoLevel} / {profile.xpForNextLevel} XP
          </p>
          <div className="flex h-2 min-w-0 flex-1 gap-0.5" aria-hidden>
            {Array.from({ length: 8 }, (_, index) => (
              <span
                key={index}
                className={index < xpFilled ? "h-full flex-1 bg-[var(--cyan)]" : "h-full flex-1 bg-[var(--hairline)]"}
              />
            ))}
          </div>
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">I → IX</p>
          <TierSingularity
            activeTier={activeTier}
            states={profile.tierProgress.map((row) => row.state)}
          />
        </div>
        <div className="flex items-center gap-1" role="img" aria-label="Last 14 days activity">
          {stats.last14Days.map((day, index) => {
            const isToday = index === stats.last14Days.length - 1;
            const tone = !day.active
              ? "bg-[var(--hairline)]"
              : isToday
                ? "bg-[var(--violet)]"
                : "bg-[var(--cyan)]";
            return <span key={day.key} title={`${day.key}: ${day.xp} XP`} className={`h-1.5 w-1.5 shrink-0 rounded-full ${tone}`} />;
          })}
        </div>
      </section>

      <div className="grid min-w-0 items-start gap-3 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <section aria-label="Daily math progress" className="os-frame os-frame-focal flex min-w-0 flex-col gap-3 p-4">
          {missionLead}
          {missionStage}
          <div className="flex flex-wrap items-center gap-3">
            {primaryHref ? (
              <Link href={primaryHref} className="inline-flex min-w-0 flex-col items-start gap-3">
                <span className="sr-only">{featured?.title ?? "Queue is clear"}</span>
                {featured ? (
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">{featured.badge}</p>
                ) : null}
                {repairCopy}
                <span className={ctaClass}>{repairFirst || !featured ? "Start Next →" : primaryLabel(featured)}</span>
              </Link>
            ) : (
              <p className="text-sm text-[var(--muted)]">Nothing is queued.</p>
            )}
            <Link
              href={conceptHref}
              className="inline-flex min-h-11 w-fit items-center self-end border border-[var(--hairline)] px-4 text-sm text-[var(--muted)] hover:text-[var(--ink)]"
            >
              Open Concept Lab
            </Link>
          </div>
        </section>

        <div className="flex min-w-0 flex-col gap-3">
          <section aria-label="Immediate directives" className="os-frame p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 className="os-kicker text-[var(--muted)]">Immediate directives</h2>
              <span className="font-mono text-[10px] tabular-nums text-[var(--muted)]">
                {String(directives.length).padStart(2, "0")}
              </span>
            </div>
            <ul className="divide-y divide-[var(--hairline)] border-t border-[var(--hairline)]">
              {directives.map((row) => (
                <li key={row.code}>
                  <Link href={row.href} className="flex min-h-11 items-center gap-2 py-2">
                    <span className={`os-kicker shrink-0 ${row.tone}`}>[{row.code}]</span>
                    <span className="min-w-0 flex-1 truncate text-[13px] text-[var(--ink)]">{row.label}</span>
                    <svg viewBox="0 0 12 12" className="h-3 w-3 shrink-0" aria-hidden>
                      <path d="M4 2l4 4-4 4" fill="none" stroke="var(--muted)" strokeWidth="1.25" />
                    </svg>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section aria-label="AI Mentor co-pilot" className="os-frame p-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="os-kicker text-[var(--muted)]">AI Mentor // Co-Pilot</h2>
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--cyan)]" aria-hidden />
            </div>
            <p className="mt-2 text-sm font-medium text-[var(--ink)]">{briefing.headline}</p>
            <p className="mt-1 line-clamp-3 text-[13px] leading-5 text-[var(--muted)]">
              <MathText text={briefing.body} />
            </p>
            <Link
              href="/mentor"
              className="mt-3 inline-flex min-h-10 items-center text-xs font-medium text-[var(--cyan)]"
            >
              Open Mentor →
            </Link>
          </section>

          <section aria-label="Mini constellation preview" className="os-frame p-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="os-kicker text-[var(--muted)]">Mini constellation</h2>
              <Link href="/map?view=universe" className="shrink-0 font-mono text-[10px] text-[var(--cyan)]">
                Open Full Universe Map →
              </Link>
            </div>
            <div className="mt-2 border border-[var(--hairline)] bg-[var(--bg)] px-2 py-1">
              <ConstellationPreview tones={clusterTones(stageNode?.id, state.mastery)} />
            </div>
          </section>
        </div>
      </div>

      <section className="min-w-0 space-y-4 border border-[var(--hairline)] bg-[var(--surface)] p-4">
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

        <section aria-label="Daily session" className="min-w-0 border border-[var(--hairline)] bg-[var(--bg)] px-4 py-3">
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
              <p className="tabular mt-0.5 truncate font-mono text-sm font-semibold text-[var(--ink)]">{slipLabel}</p>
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

        <div>
          <p className="os-kicker text-[var(--muted)]">Daily XP goal</p>
          <div role="radiogroup" aria-label="Daily XP goal" className="mt-2 grid w-full min-w-0 grid-cols-4 gap-1.5">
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
          <div className="mt-3">
            <Link href="/diagnostic" className="inline-flex min-h-10 items-center text-xs text-[var(--muted)] hover:text-[var(--ink)]">
              {state.diagnosticCompletedAt ? "Retake Diagnostic" : "Take Diagnostic"}
            </Link>
          </div>
        </div>

        <div className="flex min-w-0 flex-wrap gap-2">
          {profile.badges.map((badge) => (
            <span
              key={badge.id}
              className="border border-[var(--hairline)] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink)]"
            >
              {badge.label}
            </span>
          ))}
        </div>

        {repairFirst && featured ? (
          <Link
            href={featured.href}
            className="flex min-w-0 flex-col justify-between gap-3 border border-[var(--hairline)] bg-[var(--bg)] p-3 sm:flex-row sm:items-center"
          >
            <div className="min-w-0">
              <p className="os-kicker text-[var(--muted)]">{featured.badge}</p>
              <p className="mt-1 break-words text-sm font-semibold text-[var(--ink)]">{featured.title}</p>
            </div>
            <span className="inline-flex min-h-11 shrink-0 items-center border border-[var(--hairline)] px-3 text-sm text-[var(--ink)]">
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
                    className="flex min-w-0 flex-col justify-between gap-3 border border-[var(--hairline)] bg-[var(--bg)] p-3 sm:flex-row sm:items-center"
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
                          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ok)]">FIRe</span>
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
                  className="flex min-w-0 flex-col justify-between border border-[var(--hairline)] bg-[var(--bg)] p-4"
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
            <div className="mt-3 border border-[var(--hairline)] bg-[var(--bg)] p-5 text-sm text-[var(--ink)]">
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
        <span className="inline-flex items-center border border-[var(--hairline)] bg-[var(--bg)] px-3 py-1 font-mono text-[11px] text-[var(--muted)]">
          Sync paused
        </span>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-10 items-center border border-[var(--hairline)] bg-[var(--bg)] px-3.5 font-mono text-[11px] text-[var(--ink)] hover:border-[var(--accent)]"
        >
          Retry sync
        </button>
      </div>
    );
  }
  return (
    <span className="inline-flex items-center border border-[var(--hairline)] bg-[var(--bg)] px-3 py-1 font-mono text-[11px] text-[var(--muted)]">
      {syncMode === "cloud" || syncMode === "syncing"
        ? syncMode === "syncing"
          ? "Syncing…"
          : "Cloud synced"
        : "Saved on this device"}
    </span>
  );
}
