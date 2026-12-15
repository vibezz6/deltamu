import {
  CALCULUS_TRACK_TIERS,
  DOMAIN_LABELS,
  getFrontierNodes,
  getNode,
  getNodeStatus,
  KNOWLEDGE_GRAPH,
  TIER_LABELS,
} from "./graph";
import {
  DEFAULT_DAILY_GOAL_XP,
  REVIEW_RETRIEVABILITY_FLOOR,
  retrievability,
} from "./mastery";
import { activeMistakeSlips } from "./storage";
import type {
  DeltaMuState,
  FluencyBand,
  KnowledgeNode,
  MathTier,
  StudyEvent,
  TaskItem,
} from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;
const REVIEW_ITEM_MINUTES = 3;
const UPCOMING_REVIEW_LIMIT = 3;
const QUIZ_CLUSTER_WINDOW_MS = 30 * 60 * 1000;
const QUIZ_CLUSTER_LIMIT = 10;

export type QuizDiagnosticBand = "fast" | "steady" | "needs-repair";

export interface QuizTopicDiagnostic {
  nodeId: string;
  title: string;
  tier: MathTier;
  attempts: number;
  correct: number;
  avgResponseMs: number;
  band: QuizDiagnosticBand;
  href: string;
}

export interface QuizBreakdown {
  completedAt: number;
  totalQuestions: number;
  correctCount: number;
  totalXp: number;
  totalResponseMs: number;
  topics: QuizTopicDiagnostic[];
}

const BAND_RANK: Record<QuizDiagnosticBand, number> = {
  "needs-repair": 0,
  steady: 1,
  fast: 2,
};

export interface DueReviewNode {
  node: KnowledgeNode;
  retrievability: number;
  overdueDays: number;
  needsRepair: boolean;
}

/** Latest study event per topic. Events are stored newest-first; equal timestamps keep that order. */
function latestEventByNode(state: DeltaMuState): Map<string, StudyEvent> {
  const latest = new Map<string, StudyEvent>();
  for (const event of state.events) {
    const prev = latest.get(event.nodeId);
    if (!prev || event.createdAt > prev.createdAt) latest.set(event.nodeId, event);
  }
  return latest;
}

/**
 * Topics whose newest study event is a missed quiz question.
 * Any later correct lesson, review, quiz, or diagnostic on that topic drops it.
 */
export function getRecentQuizMissedNodeIds(state: DeltaMuState): string[] {
  const missed: StudyEvent[] = [];
  for (const event of latestEventByNode(state).values()) {
    if (event.kind === "quiz" && event.correct === false) missed.push(event);
  }
  missed.sort((a, b) => b.createdAt - a.createdAt || (a.nodeId < b.nodeId ? -1 : 1));
  return missed.map((event) => event.nodeId);
}

export function aggregateQuizDiagnostics(
  outcomes: Array<{ nodeId: string; correct: boolean; responseMs: number; fluency: FluencyBand }>,
): QuizTopicDiagnostic[] {
  const order: string[] = [];
  const groups = new Map<string, typeof outcomes>();
  for (const outcome of outcomes) {
    const rows = groups.get(outcome.nodeId);
    if (!rows) {
      groups.set(outcome.nodeId, [outcome]);
      order.push(outcome.nodeId);
    } else {
      rows.push(outcome);
    }
  }

  const topics: QuizTopicDiagnostic[] = [];
  for (const nodeId of order) {
    const rows = groups.get(nodeId)!;
    const node = getNode(nodeId);
    const attempts = rows.length;
    const correct = rows.filter((row) => row.correct).length;
    const avgResponseMs = Math.round(
      rows.reduce((sum, row) => sum + row.responseMs, 0) / Math.max(1, attempts),
    );
    let band: QuizDiagnosticBand = "steady";
    if (correct < attempts) band = "needs-repair";
    else if (rows.every((row) => row.fluency === "fast")) band = "fast";
    topics.push({
      nodeId,
      title: node?.title ?? nodeId,
      tier: node?.tier ?? 1,
      attempts,
      correct,
      avgResponseMs,
      band,
      href: band === "needs-repair" ? `/session/${nodeId}?mode=review` : `/session/${nodeId}`,
    });
  }

  return topics.sort((a, b) => {
    const rank = BAND_RANK[a.band] - BAND_RANK[b.band];
    if (rank !== 0) return rank;
    return order.indexOf(a.nodeId) - order.indexOf(b.nodeId);
  });
}

/** Most recent quiz cluster: quiz events inside 30 minutes of the latest one, capped at 10. */
export function getLatestQuizBreakdown(state: DeltaMuState): QuizBreakdown | null {
  const quizEvents = state.events.filter((event) => event.kind === "quiz");
  if (quizEvents.length === 0) return null;
  const completedAt = quizEvents.reduce((latest, event) => Math.max(latest, event.createdAt), 0);
  const cluster = quizEvents
    .filter((event) => event.createdAt >= completedAt - QUIZ_CLUSTER_WINDOW_MS && event.createdAt <= completedAt)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, QUIZ_CLUSTER_LIMIT)
    .reverse();
  return {
    completedAt,
    totalQuestions: cluster.length,
    correctCount: cluster.filter((event) => event.correct).length,
    totalXp: cluster.reduce((sum, event) => sum + event.xpEarned, 0),
    totalResponseMs: cluster.reduce((sum, event) => sum + event.responseMs, 0),
    topics: aggregateQuizDiagnostics(cluster),
  };
}

export function formatFireCreditSummary(refreshedCount: number): string | null {
  if (!Number.isFinite(refreshedCount) || refreshedCount <= 0) return null;
  const count = Math.floor(refreshedCount);
  if (count <= 0) return null;
  if (count === 1) return "Also refreshed 1 prerequisite topic via FIRe";
  return `Also refreshed ${count} prerequisite topics via FIRe`;
}

export function getDueReviewNodes(
  state: DeltaMuState,
  now = Date.now(),
): DueReviewNode[] {
  const repairIds = getRecentQuizMissedNodeIds(state);
  const repairSet = new Set(repairIds);
  const due: DueReviewNode[] = [];
  for (const node of KNOWLEDGE_GRAPH) {
    const rec = state.mastery[node.id];
    if (!rec || rec.status !== "mastered") continue;
    const r = retrievability(rec, now);
    const isDueByTime = rec.dueAt !== null && rec.dueAt <= now;
    const needsRepair = Boolean(rec.needsRepair || repairSet.has(node.id));
    if (isDueByTime || r < REVIEW_RETRIEVABILITY_FLOOR || needsRepair) {
      const overdueDays = rec.dueAt ? Math.max(0, (now - rec.dueAt) / DAY_MS) : 0;
      due.push({
        node,
        retrievability: r,
        overdueDays,
        needsRepair,
      });
    }
  }
  return due.sort((a, b) => {
    if (a.needsRepair !== b.needsRepair) return a.needsRepair ? -1 : 1;
    if (a.needsRepair && b.needsRepair) {
      const aIdx = repairIds.indexOf(a.node.id);
      const bIdx = repairIds.indexOf(b.node.id);
      if (aIdx !== bIdx) {
        if (aIdx === -1) return 1;
        if (bIdx === -1) return -1;
        return aIdx - bIdx;
      }
    }
    return a.retrievability - b.retrievability;
  });
}

const INTERLEAVED_REVIEW_CAP = 5;

/**
 * Queue for /session/review.
 * Due mastered nodes come first, weakest retrievability first, capped at 5 problems
 * so returning after several days never traps the learner in an overwhelming backlog wall.
 * Remaining mastered nodes pad the queue to 5; 1-4 distinct topics repeat round-robin.
 */
export function pickInterleavedReviewNodeIds(
  state: DeltaMuState,
  now = Date.now(),
): string[] {
  const mastered = KNOWLEDGE_GRAPH.filter(
    (node) => state.mastery[node.id]?.status === "mastered",
  );
  if (mastered.length === 0) return [];

  const due = getDueReviewNodes(state, now);
  if (due.length >= INTERLEAVED_REVIEW_CAP) {
    return due.slice(0, INTERLEAVED_REVIEW_CAP).map((item) => item.node.id);
  }

  const dueIds = due.map((item) => item.node.id);
  const dueSet = new Set(dueIds);
  const fillers = mastered
    .filter((node) => !dueSet.has(node.id))
    .map((node) => {
      const record = state.mastery[node.id]!;
      return {
        id: node.id,
        retrievability: retrievability(record, now),
        lastReviewedAt: record.lastReviewedAt ?? 0,
      };
    })
    .sort((a, b) => {
      if (a.retrievability !== b.retrievability) return a.retrievability - b.retrievability;
      return b.lastReviewedAt - a.lastReviewedAt;
    });

  const distinct = dueIds.slice(0, 5);
  for (const filler of fillers) {
    if (distinct.length >= 5) break;
    distinct.push(filler.id);
  }
  if (distinct.length === 0) return [];
  if (distinct.length >= 5) return distinct;

  const queue: string[] = [];
  for (let index = 0; index < 5; index += 1) {
    queue.push(distinct[index % distinct.length]!);
  }
  return queue;
}

export function buildTaskFeed(
  state: DeltaMuState,
  now = Date.now(),
): TaskItem[] {
  const tasks: TaskItem[] = [];
  const masteredCount = KNOWLEDGE_GRAPH.filter(
    (n) => state.mastery[n.id]?.status === "mastered",
  ).length;

  // 1. Placement diagnostic if never taken and early in progression
  if (!state.diagnosticCompletedAt && masteredCount < 3) {
    tasks.push({
      id: "task-diagnostic",
      kind: "diagnostic",
      title: "5-Minute Placement Diagnostic",
      subtitle: "Skip what you already know and jump straight to your exact Knowledge Frontier.",
      href: "/diagnostic",
      estMinutes: 5,
      xpReward: 25,
      priorityScore: 100,
      badge: "Start Here",
    });
  }

  // 2. Quiz repairs first, then spaced review (up to 2), plus one mixed sitting
  const dueNodes = getDueReviewNodes(state, now);
  const repairNodes = dueNodes.filter((item) => item.needsRepair);
  const spacedNodes = dueNodes.filter((item) => !item.needsRepair);
  repairNodes.forEach((item, index) => {
    tasks.push({
      id: `task-repair-${item.node.id}`,
      kind: "review",
      title: `Repair: ${item.node.title}`,
      subtitle: `Missed on the latest mastery quiz · ${DOMAIN_LABELS[item.node.domain]}`,
      href: `/session/${item.node.id}?mode=review`,
      nodeId: item.node.id,
      estMinutes: 3,
      xpReward: 12,
      priorityScore: 120 - index * 0.01,
      badge: "Needs Repair",
    });
  });
  if (dueNodes.length >= 2) {
    tasks.push({
      id: "task-interleaved-review",
      kind: "review",
      title: "Start Interleaved Review",
      subtitle: "Mix the topics that are due, weakest memory first.",
      href: "/session/review",
      estMinutes: 5,
      xpReward: 30,
      priorityScore: 98,
      badge: "Interleaved",
    });
  }
  for (const item of spacedNodes.slice(0, 2)) {
    const pct = Math.round(item.retrievability * 100);
    tasks.push({
      id: `task-review-${item.node.id}`,
      kind: "review",
      title: `Review: ${item.node.title}`,
      subtitle: `Memory retention ~${pct}% · ${DOMAIN_LABELS[item.node.domain]}`,
      href: `/session/${item.node.id}?mode=review`,
      nodeId: item.node.id,
      estMinutes: 3,
      xpReward: 12,
      priorityScore: 95 - pct / 10,
      badge: "Spaced Review",
    });
  }

  // 3. Frontier lessons (up to 3 unlocked lessons, prioritizing in-progress)
  const frontier = getFrontierNodes(state.mastery);
  for (const node of frontier.slice(0, 3)) {
    const rec = state.mastery[node.id];
    const progress = rec?.status === "learning" ? rec.masteryScore : 0;
    tasks.push({
      id: `task-lesson-${node.id}`,
      kind: "lesson",
      title: node.title,
      subtitle:
        progress > 0
          ? `${progress}% mastered · ${DOMAIN_LABELS[node.domain]} (Tier ${node.tier})`
          : `New topic · ${DOMAIN_LABELS[node.domain]} (Tier ${node.tier})`,
      href: `/session/${node.id}`,
      nodeId: node.id,
      estMinutes: 6,
      xpReward: node.xpValue + 16,
      priorityScore: progress > 0 ? 88 : 80 - node.tier,
      badge: progress > 0 ? `${progress}% In Progress` : `Tier ${node.tier} Ready`,
    });
  }

  // 4. Mixed Mastery Quiz once at least 3 topics are mastered
  if (masteredCount >= 3) {
    tasks.push({
      id: "task-quiz",
      kind: "quiz",
      title: "Mixed Mastery Quiz (5 Problems)",
      subtitle: `Interleaved speed & accuracy check across your ${masteredCount} mastered topics.`,
      href: "/session/quiz",
      estMinutes: 4,
      xpReward: 25,
      priorityScore: 70,
      badge: "Mastery Check",
    });
  }

  return tasks.sort((a, b) => b.priorityScore - a.priorityScore);
}

function localDayKey(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export interface DailyStats {
  todayXp: number;
  dailyGoalXp: number;
  totalXp: number;
  masteredCount: number;
  totalNodes: number;
  dueReviewCount: number;
  streakDays: number;
  last14Days: Array<{ key: string; xp: number; active: boolean }>;
}

export function getDailyStats(
  state: DeltaMuState,
  now = Date.now(),
): DailyStats {
  const todayKey = localDayKey(now);
  const xpByDay = new Map<string, number>();
  let totalXp = 0;

  for (const ev of state.events) {
    totalXp += ev.xpEarned;
    const k = localDayKey(ev.createdAt);
    xpByDay.set(k, (xpByDay.get(k) ?? 0) + ev.xpEarned);
  }

  const todayXp = xpByDay.get(todayKey) ?? 0;

  const last14Days: Array<{ key: string; xp: number; active: boolean }> = [];
  for (let i = 13; i >= 0; i--) {
    const k = localDayKey(now - i * DAY_MS);
    const xp = xpByDay.get(k) ?? 0;
    last14Days.push({ key: k, xp, active: xp > 0 });
  }

  // Consecutive active days ending today or yesterday
  let streakDays = 0;
  let offset = (xpByDay.get(todayKey) ?? 0) > 0 ? 0 : 1;
  while (offset < 365) {
    const k = localDayKey(now - offset * DAY_MS);
    if ((xpByDay.get(k) ?? 0) > 0) {
      streakDays += 1;
      offset += 1;
    } else {
      break;
    }
  }

  const masteredCount = KNOWLEDGE_GRAPH.filter(
    (n) => state.mastery[n.id]?.status === "mastered",
  ).length;

  const eventsTotalXp = totalXp;
  totalXp = Math.max(state.lifetimeXp ?? 0, eventsTotalXp);

  return {
    todayXp,
    dailyGoalXp: state.dailyGoalXp || DEFAULT_DAILY_GOAL_XP,
    totalXp,
    masteredCount,
    totalNodes: KNOWLEDGE_GRAPH.length,
    dueReviewCount: getDueReviewNodes(state, now).length,
    streakDays,
    last14Days,
  };
}

export interface CalculusTierStat {
  tier: (typeof CALCULUS_TRACK_TIERS)[number];
  title: string;
  total: number;
  mastered: number;
}

export interface CalculusTrackStats {
  tiers: CalculusTierStat[];
  total: number;
  mastered: number;
  readinessPct: number;
  bottleneck: CalculusTierStat | null;
}

/** Mastery across Tiers 1–9. Tier 10 does not move the readiness percentage. */
export function calculusTrackStats(state: DeltaMuState): CalculusTrackStats {
  const tiers: CalculusTierStat[] = CALCULUS_TRACK_TIERS.map((tier) => {
    const nodes = KNOWLEDGE_GRAPH.filter((node) => node.tier === tier);
    const mastered = nodes.filter((node) => state.mastery[node.id]?.status === "mastered").length;
    return {
      tier,
      title: TIER_LABELS[tier].title,
      total: nodes.length,
      mastered,
    };
  });
  const mastered = tiers.reduce((sum, tier) => sum + tier.mastered, 0);
  const total = tiers.reduce((sum, tier) => sum + tier.total, 0);
  return {
    tiers,
    total,
    mastered,
    readinessPct: total > 0 ? Math.round((mastered / total) * 100) : 0,
    bottleneck: tiers.find((tier) => tier.mastered < tier.total) ?? null,
  };
}

export function formatCalculusReadiness(stats: CalculusTrackStats): string {
  const next = stats.bottleneck ? `Next: ${stats.bottleneck.title}` : "Next: Calculus ready";
  return `0 → Calculus readiness · ${stats.readinessPct}% · ${stats.mastered} / ${stats.total} topics · ${next}`;
}

export type DeskFocus =
  | "diagnostic"
  | "slip-repair"
  | "spaced-review"
  | "frontier-lesson"
  | "mixed-check";

export interface UpcomingReview {
  nodeId: string;
  title: string;
  dueAt: number;
  href: string;
}

export interface QueueCheckpoint {
  tier: number;
  href: string;
}

export interface DailyQueueSummary {
  queueMinutes: number;
  queueXp: number;
  taskCount: number;
  dueReviewCount: number;
  openSlipCount: number;
  todayXp: number;
  dailyGoalXp: number;
  xpProgressPct: number;
  goalMet: boolean;
  focus: DeskFocus;
  sittingMinutes: number;
  nextCheckpoint: QueueCheckpoint | null;
  upcomingReviews: UpcomingReview[];
}

/** Diagnostic, then open slips, then due reviews, then the frontier, then a mixed check. */
function deskFocus(tasks: TaskItem[], openSlipCount: number, dueReviewCount: number): DeskFocus {
  if (tasks.some((task) => task.kind === "diagnostic")) return "diagnostic";
  if (openSlipCount > 0) return "slip-repair";
  if (dueReviewCount > 0) return "spaced-review";
  if (tasks.some((task) => task.kind === "lesson")) return "frontier-lesson";
  return "mixed-check";
}

function nextCheckpointFor(state: DeltaMuState): QueueCheckpoint | null {
  const bottleneck = calculusTrackStats(state).bottleneck;
  if (!bottleneck || bottleneck.tier < 1 || bottleneck.tier > 9) return null;
  return {
    tier: bottleneck.tier,
    href: `/session/quiz?tier=${bottleneck.tier}`,
  };
}

function upcomingReviewsFor(state: DeltaMuState, now: number): UpcomingReview[] {
  const dueIds = new Set(getDueReviewNodes(state, now).map((item) => item.node.id));
  const upcoming: UpcomingReview[] = [];
  for (const node of KNOWLEDGE_GRAPH) {
    const record = state.mastery[node.id];
    if (!record || record.status !== "mastered") continue;
    if (record.dueAt === null || record.dueAt <= now) continue;
    if (dueIds.has(node.id)) continue;
    upcoming.push({
      nodeId: node.id,
      title: node.title,
      dueAt: record.dueAt,
      href: `/session/${node.id}?mode=review`,
    });
  }
  upcoming.sort((a, b) => {
    if (a.dueAt !== b.dueAt) return a.dueAt - b.dueAt;
    if (a.nodeId < b.nodeId) return -1;
    if (a.nodeId > b.nodeId) return 1;
    return 0;
  });
  return upcoming.slice(0, UPCOMING_REVIEW_LIMIT);
}

export function formatQueueMinutes(n: number): string {
  const minutes = Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
  return `~${minutes} min`;
}

export function formatXpGain(n: number): string {
  const xp = Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
  return `+${xp} XP`;
}

export function summarizeDailyQueue(state: DeltaMuState, now = Date.now()): DailyQueueSummary {
  const tasks = buildTaskFeed(state, now);
  const stats = getDailyStats(state, now);
  const openSlipCount = activeMistakeSlips(state).length;
  const dueReviewCount = stats.dueReviewCount;
  const xpProgressPct =
    stats.dailyGoalXp > 0
      ? Math.min(100, Math.round((stats.todayXp / stats.dailyGoalXp) * 100))
      : 0;

  return {
    queueMinutes: tasks.reduce((sum, task) => sum + task.estMinutes, 0),
    queueXp: tasks.reduce((sum, task) => sum + task.xpReward, 0),
    taskCount: tasks.length,
    dueReviewCount,
    openSlipCount,
    todayXp: stats.todayXp,
    dailyGoalXp: stats.dailyGoalXp,
    xpProgressPct,
    goalMet: stats.todayXp >= stats.dailyGoalXp,
    focus: deskFocus(tasks, openSlipCount, dueReviewCount),
    sittingMinutes: dueReviewCount * REVIEW_ITEM_MINUTES,
    nextCheckpoint: nextCheckpointFor(state),
    upcomingReviews: upcomingReviewsFor(state, now),
  };
}

function isQuizTierFilter(value: number | undefined): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 10;
}

/**
 * Mixed quiz ids.
 * An omitted or invalid tier keeps today's behavior: weakest mastered topics,
 * or the three-node fallback when nothing is mastered.
 * A tier 1–10 filter orders due mastered (weakest retrievability), learning,
 * available, other mastered, then locked, and round-robins up to `count`.
 */
export function pickMixedQuizNodeIds(
  state: DeltaMuState,
  count = 5,
  tierFilter?: number,
  now = Date.now(),
): string[] {
  if (!isQuizTierFilter(tierFilter)) {
    const mastered = KNOWLEDGE_GRAPH.filter(
      (n) => state.mastery[n.id]?.status === "mastered",
    ).map((n) => ({
      id: n.id,
      r: retrievability(state.mastery[n.id], now),
    }));

    mastered.sort((a, b) => a.r - b.r);
    const chosen = mastered.slice(0, count).map((m) => m.id);
    if (chosen.length === 0) return ["place-value", "multi-digit-ops", "order-of-ops"];
    return chosen;
  }

  const nodes = KNOWLEDGE_GRAPH.filter((node) => node.tier === tierFilter);
  const dueIds = new Set(
    getDueReviewNodes(state, now)
      .filter((item) => item.node.tier === tierFilter)
      .map((item) => item.node.id),
  );
  const dueMastered: Array<{ id: string; r: number }> = [];
  const learning: string[] = [];
  const available: string[] = [];
  const otherMastered: Array<{ id: string; r: number }> = [];
  const locked: string[] = [];

  for (const node of nodes) {
    const status = getNodeStatus(node.id, state.mastery);
    if (status === "mastered" && dueIds.has(node.id)) {
      dueMastered.push({ id: node.id, r: retrievability(state.mastery[node.id], now) });
    } else if (status === "learning") {
      learning.push(node.id);
    } else if (status === "available") {
      available.push(node.id);
    } else if (status === "mastered") {
      otherMastered.push({ id: node.id, r: retrievability(state.mastery[node.id], now) });
    } else {
      locked.push(node.id);
    }
  }

  dueMastered.sort((a, b) => a.r - b.r);
  otherMastered.sort((a, b) => a.r - b.r);
  // Never sample locked/unlearned nodes when the learner has mastered, learning, or available nodes in this tier.
  const unlockedOrdered = [
    ...dueMastered.map((item) => item.id),
    ...otherMastered.map((item) => item.id),
    ...learning,
    ...available,
  ];
  const ordered = unlockedOrdered.length > 0 ? unlockedOrdered : locked;
  if (ordered.length === 0) return ordered;
  if (ordered.length >= count) return ordered.slice(0, count);

  const queue: string[] = [];
  for (let index = 0; index < count; index += 1) {
    queue.push(ordered[index % ordered.length]!);
  }
  return queue;
}

export function summarizeEventsAccuracy(events: StudyEvent[]): {
  attempts: number;
  accuracyPct: number;
} {
  if (events.length === 0) return { attempts: 0, accuracyPct: 0 };
  const correct = events.filter((e) => e.correct).length;
  return {
    attempts: events.length,
    accuracyPct: Math.round((correct / events.length) * 100),
  };
}
