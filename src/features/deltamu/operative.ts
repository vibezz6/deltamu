import {
  CALCULUS_TRACK_TIERS,
  getNode,
  KNOWLEDGE_GRAPH,
  TIER_LABELS,
} from "./graph";
import { retrievability } from "./mastery";
import { activeMistakeSlips } from "./storage";
import { calculusTrackStats, getDailyStats, getDueReviewNodes } from "./taskFeed";
import { computeFogSummary } from "./unlocks";
import type { DeltaMuState, KnowledgeNode, MathDomain, MathTier, StudyEvent } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const ALGEBRA_DOMAINS: readonly MathDomain[] = ["pre-algebra", "linear-algebra", "algebra-2"];
const GEOMETRY_DOMAINS: readonly MathDomain[] = ["geometry-data", "trig-precalc"];

/**
 * Rank follows the highest fully cleared tier on the 1–9 track.
 * 0 → Foundations, 1–3 → Pre-Algebra, 4 → Linear, 5–6 → Algebra,
 * 7 → Precalculus, 8–9 → Calculus.
 */
export type RankTitle =
  | "Foundations Initiate"
  | "Pre-Algebra Scout"
  | "Linear Navigator"
  | "Algebraic Architect"
  | "Precalculus Strategist"
  | "Calculus Vanguard";

export interface OperativeAttribute {
  id: string;
  label: string;
  value: number;
}

export interface TierProgress {
  tier: (typeof CALCULUS_TRACK_TIERS)[number];
  title: string;
  mastered: number;
  total: number;
  pct: number;
  state: "complete" | "active" | "locked";
}

export interface OperativeBadge {
  id:
    | "diagnostic-calibrated"
    | "foundations-cleared"
    | "streak-orbit"
    | "fire-steward"
    | "slip-free"
    | "calculus-singularity";
  label: string;
  detail: string;
  earned: boolean;
  /** Live milestone progress, e.g. "26 / 60 calc track" or "86% / 85% FIRe". */
  progressLabel: string;
  /** Proportional progress toward earning the badge, 0–100. Earned badges sit at 100. */
  progressPct: number;
}

export type OperativeAttributeId =
  | "algebraic-fluency"
  | "analytical-speed"
  | "retention-stability"
  | "geometric-trig-insight"
  | "calculus-readiness";

/** One concrete next step for an attribute, ready to render as a Train link. */
export interface AttributeRecommendation {
  attributeId: OperativeAttributeId;
  attributeLabel: string;
  nodeId: string;
  nodeTitle: string;
  tier: MathTier;
  /** e.g. "Next frontier · Tier V" or "Lowest retention · 62%". */
  reason: string;
  href: string;
  mode: "study" | "review";
}

export interface OrbitPulseDay {
  dateKey: string;
  label: string;
  xp: number;
  events: number;
  intensity: 0 | 1 | 2 | 3;
}

export interface OperativeProfile {
  level: number;
  rankTitle: RankTitle;
  totalXp: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  levelProgressPct: number;
  masteredCount: number;
  totalNodes: number;
  calculusTrackMastered: number;
  calculusTrackTotal: number;
  masteryPct: number;
  streakDays: number;
  dueReviewCount: number;
  openSlipCount: number;
  avgRetentionPct: number;
  attributes: OperativeAttribute[];
  tierProgress: TierProgress[];
  badges: OperativeBadge[];
  orbitPulse14d: OrbitPulseDay[];
}

function utcDayKey(ts: number): string {
  const d = new Date(ts);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** XP to leave level L. Level 1 costs 50, level 2 costs 100, and so on. */
function xpToAdvance(level: number): number {
  return 50 * level;
}

export function levelFromTotalXp(totalXp: number): {
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  levelProgressPct: number;
} {
  const xp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  let spent = 0;
  while (level < 99) {
    const need = xpToAdvance(level);
    if (xp < spent + need) break;
    spent += need;
    level += 1;
  }
  const xpForNextLevel = xpToAdvance(level);
  const xpIntoLevel = xp - spent;
  const levelProgressPct = Math.round((xpIntoLevel / xpForNextLevel) * 100);
  return { level, xpIntoLevel, xpForNextLevel, levelProgressPct };
}

function domainMasteryPct(state: DeltaMuState, domains: readonly MathDomain[]): number {
  const nodes = KNOWLEDGE_GRAPH.filter((node) => domains.includes(node.domain));
  if (nodes.length === 0) return 0;
  const mastered = nodes.filter((node) => state.mastery[node.id]?.status === "mastered").length;
  return Math.round((mastered / nodes.length) * 100);
}

function analyticalSpeed(events: StudyEvent[]): number {
  const graded = events.filter((event) => event.correct);
  if (graded.length === 0) return 0;
  const total = graded.reduce((sum, event) => {
    if (event.fluency === "fast") return sum + 100;
    if (event.fluency === "steady") return sum + 70;
    return sum + 40;
  }, 0);
  return Math.round(total / graded.length);
}

function pulseIntensity(xp: number, events: number): 0 | 1 | 2 | 3 {
  if (events <= 0 && xp <= 0) return 0;
  if (xp >= 80 || events >= 6) return 3;
  if (xp >= 30 || events >= 3) return 2;
  return 1;
}

function rankForClearedTier(clearedTier: number): RankTitle {
  if (clearedTier >= 8) return "Calculus Vanguard";
  if (clearedTier >= 7) return "Precalculus Strategist";
  if (clearedTier >= 5) return "Algebraic Architect";
  if (clearedTier >= 4) return "Linear Navigator";
  if (clearedTier >= 1) return "Pre-Algebra Scout";
  return "Foundations Initiate";
}

function buildTierProgress(state: DeltaMuState): TierProgress[] {
  const rows: TierProgress[] = CALCULUS_TRACK_TIERS.map((tier) => {
    const nodes = KNOWLEDGE_GRAPH.filter((node) => node.tier === tier);
    const mastered = nodes.filter((node) => state.mastery[node.id]?.status === "mastered").length;
    const total = nodes.length;
    const pct = total > 0 ? Math.round((mastered / total) * 100) : 0;
    const complete = total > 0 && mastered === total;
    return {
      tier,
      title: TIER_LABELS[tier].title,
      mastered,
      total,
      pct,
      state: complete ? "complete" : "locked",
    };
  });

  const earliestIncomplete = rows.findIndex((row) => row.state !== "complete");
  return rows.map((row, index) => {
    if (row.state === "complete") return row;
    const active = row.mastered > 0 || index === earliestIncomplete;
    return { ...row, state: active ? "active" : "locked" };
  });
}

function emptyOrbit(): OrbitPulseDay[] {
  return Array.from({ length: 14 }, () => ({
    dateKey: "",
    label: "",
    xp: 0,
    events: 0,
    intensity: 0 as const,
  }));
}

function buildOrbit(state: DeltaMuState, now: number): OrbitPulseDay[] {
  // now === 0 is the SSR / first hydration pass. Local weekdays would diverge
  // across timezones, so the orbit stays an empty 14-day strip until the
  // client clock is available.
  if (now <= 0) return emptyOrbit();

  const byDay = new Map<string, { xp: number; events: number }>();
  for (const event of state.events) {
    const key = utcDayKey(event.createdAt);
    const prev = byDay.get(key) ?? { xp: 0, events: 0 };
    prev.xp += event.xpEarned;
    prev.events += 1;
    byDay.set(key, prev);
  }

  const days: OrbitPulseDay[] = [];
  for (let offset = 13; offset >= 0; offset -= 1) {
    const ts = now - offset * DAY_MS;
    const dateKey = utcDayKey(ts);
    const bucket = byDay.get(dateKey) ?? { xp: 0, events: 0 };
    days.push({
      dateKey,
      label: WEEKDAY[new Date(ts).getUTCDay()] ?? "Sun",
      xp: bucket.xp,
      events: bucket.events,
      intensity: pulseIntensity(bucket.xp, bucket.events),
    });
  }
  return days;
}

function averageRetentionPct(state: DeltaMuState, now: number): number {
  const mastered = KNOWLEDGE_GRAPH.filter(
    (node) => state.mastery[node.id]?.status === "mastered",
  );
  if (mastered.length === 0) return 0;
  const total = mastered.reduce(
    (sum, node) => sum + retrievability(state.mastery[node.id], now),
    0,
  );
  return Math.round((total / mastered.length) * 100);
}

export function computeOperativeProfile(
  state: DeltaMuState,
  now = Date.now(),
): OperativeProfile {
  const stats = getDailyStats(state, now);
  const track = calculusTrackStats(state);
  const level = levelFromTotalXp(stats.totalXp);
  const tierProgress = buildTierProgress(state);
  const clearedTier = tierProgress.reduce(
    (highest, row) => (row.state === "complete" ? Math.max(highest, row.tier) : highest),
    0,
  );
  const openSlipCount = activeMistakeSlips(state).length;
  const avgRetentionPct = averageRetentionPct(state, now);
  const foundations = tierProgress.find((row) => row.tier === 1);
  const foundationsCleared = foundations?.state === "complete";
  const fireSteward = KNOWLEDGE_GRAPH.some((node) => {
    const record = state.mastery[node.id];
    return record?.status === "mastered" && record.stabilityDays > 3;
  });
  const studied = state.events.length > 0 || stats.masteredCount > 0;
  const calculusComplete = track.total > 0 && track.mastered === track.total;

  const persisted = state.earnedBadges ?? {};
  const diagnosticDone = state.diagnosticCompletedAt != null || Boolean(persisted["diagnostic-calibrated"]);
  const streakEarned = stats.streakDays >= 7 || Boolean(persisted["streak-orbit"]);
  const slipFreeEarned = (studied && openSlipCount === 0) || Boolean(persisted["slip-free"]);
  const foundationsBadgeEarned = Boolean(foundationsCleared) || Boolean(persisted["foundations-cleared"]);
  const fireBadgeEarned = fireSteward || Boolean(persisted["fire-steward"]);
  const calculusBadgeEarned = calculusComplete || Boolean(persisted["calculus-singularity"]);
  const fireProgressPct = fireBadgeEarned
    ? 100
    : Math.min(99, Math.round((avgRetentionPct / 85) * 100));
  const badges: OperativeBadge[] = [
    {
      id: "diagnostic-calibrated",
      label: "Diagnostic Calibrated",
      detail: diagnosticDone
        ? "Placement diagnostic is on record."
        : "Run the placement diagnostic to calibrate your frontier.",
      earned: diagnosticDone,
      progressLabel: diagnosticDone ? "1 / 1 diagnostic" : "0 / 1 diagnostic",
      progressPct: diagnosticDone ? 100 : 0,
    },
    {
      id: "foundations-cleared",
      label: "Foundations Cleared",
      detail: foundations
        ? `${foundations.mastered} / ${foundations.total} Tier 1 topics mastered.`
        : "Tier 1 is not on this graph.",
      earned: foundationsBadgeEarned,
      progressLabel: foundations
        ? `${foundations.mastered} / ${foundations.total} foundations`
        : "0 / 0 foundations",
      progressPct: foundationsBadgeEarned ? 100 : (foundations?.pct ?? 0),
    },
    {
      id: "streak-orbit",
      label: "Streak Orbit",
      detail: `${stats.streakDays} active day${stats.streakDays === 1 ? "" : "s"} in the current streak.`,
      earned: streakEarned,
      progressLabel: `${Math.min(stats.streakDays, 7)} / 7d streak`,
      progressPct: streakEarned ? 100 : Math.round((stats.streakDays / 7) * 100),
    },
    {
      id: "fire-steward",
      label: "FIRe Steward",
      detail: fireBadgeEarned
        ? "A mastered topic has been reinforced past its first stability."
        : "Review a mastered topic to raise its stability past 3 days.",
      earned: fireBadgeEarned,
      progressLabel: `${avgRetentionPct}% / 85% FIRe`,
      progressPct: fireProgressPct,
    },
    {
      id: "slip-free",
      label: "Slip Free",
      detail:
        openSlipCount === 0
          ? "No open mistake slips."
          : `${openSlipCount} open slip${openSlipCount === 1 ? "" : "s"} still named.`,
      earned: slipFreeEarned,
      progressLabel: `${openSlipCount} open slips`,
      progressPct: slipFreeEarned ? 100 : 0,
    },
    {
      id: "calculus-singularity",
      label: "Calculus Singularity",
      detail: `${track.mastered} / ${track.total} calculus-track topics mastered.`,
      earned: calculusBadgeEarned,
      progressLabel: `${track.mastered} / ${track.total} calc track`,
      progressPct: calculusBadgeEarned
        ? 100
        : track.total > 0
          ? Math.round((track.mastered / track.total) * 100)
          : 0,
    },
  ];

  const attributes: OperativeAttribute[] = [
    {
      id: "algebraic-fluency",
      label: "Algebraic Fluency",
      value: domainMasteryPct(state, ALGEBRA_DOMAINS),
    },
    {
      id: "analytical-speed",
      label: "Analytical Speed",
      value: analyticalSpeed(state.events),
    },
    {
      id: "retention-stability",
      label: "Retention Stability",
      value: avgRetentionPct,
    },
    {
      id: "geometric-trig-insight",
      label: "Geometric & Trig Insight",
      value: domainMasteryPct(state, GEOMETRY_DOMAINS),
    },
    {
      id: "calculus-readiness",
      label: "Calculus Readiness",
      value: track.readinessPct,
    },
  ];

  return {
    level: level.level,
    rankTitle: rankForClearedTier(clearedTier),
    totalXp: stats.totalXp,
    xpIntoLevel: level.xpIntoLevel,
    xpForNextLevel: level.xpForNextLevel,
    levelProgressPct: level.levelProgressPct,
    masteredCount: stats.masteredCount,
    totalNodes: KNOWLEDGE_GRAPH.length,
    calculusTrackMastered: track.mastered,
    calculusTrackTotal: track.total,
    masteryPct:
      KNOWLEDGE_GRAPH.length > 0
        ? Math.round((stats.masteredCount / KNOWLEDGE_GRAPH.length) * 100)
        : 0,
    streakDays: stats.streakDays,
    dueReviewCount: getDueReviewNodes(state, now).length,
    openSlipCount,
    avgRetentionPct,
    attributes,
    tierProgress,
    badges,
    orbitPulse14d: buildOrbit(state, now),
  };
}

const TIER_ROMAN: Record<MathTier, string> = {
  1: "I",
  2: "II",
  3: "III",
  4: "IV",
  5: "V",
  6: "VI",
  7: "VII",
  8: "VIII",
  9: "IX",
  10: "X",
};

const ATTRIBUTE_LABELS: Record<OperativeAttributeId, string> = {
  "algebraic-fluency": "Algebraic Fluency",
  "analytical-speed": "Analytical Speed",
  "retention-stability": "Retention Stability",
  "geometric-trig-insight": "Geometric & Trig Insight",
  "calculus-readiness": "Calculus Readiness",
};

function toRecommendation(
  attributeId: OperativeAttributeId,
  node: KnowledgeNode,
  reason: string,
  mode: "study" | "review",
): AttributeRecommendation {
  return {
    attributeId,
    attributeLabel: ATTRIBUTE_LABELS[attributeId],
    nodeId: node.id,
    nodeTitle: node.title,
    tier: node.tier,
    reason,
    href: mode === "review" ? `/session/${node.id}?mode=review` : `/session/${node.id}`,
    mode,
  };
}

/** Weakest practiced topic in a pool: lowest mastery score, then lowest tier. */
function weakestInPool(state: DeltaMuState, pool: KnowledgeNode[]): KnowledgeNode | null {
  let weakest: KnowledgeNode | null = null;
  let weakestScore = Infinity;
  for (const node of pool) {
    const record = state.mastery[node.id];
    if (!record) continue;
    if (record.masteryScore < weakestScore) {
      weakest = node;
      weakestScore = record.masteryScore;
    }
  }
  return weakest;
}

/**
 * Exact next training step for one operative attribute. Frontier topics win
 * for domain attributes; retention and speed fall back to the weakest or
 * slowest practiced topic, then to the first frontier topic overall.
 */
export function getAttributeRecommendation(
  state: DeltaMuState,
  attributeId: OperativeAttributeId | string,
  now = Date.now(),
): AttributeRecommendation | null {
  const id = attributeId as OperativeAttributeId;
  if (!(id in ATTRIBUTE_LABELS)) return null;
  const fog = computeFogSummary(state.mastery);
  const byTierThenGraph = [...KNOWLEDGE_GRAPH].sort((a, b) => a.tier - b.tier);
  const firstFrontier = (pool: readonly KnowledgeNode[]) =>
    byTierThenGraph.find((node) => pool.includes(node) && fog.byNode[node.id] === "frontier") ??
    null;
  const anyFrontier = firstFrontier(KNOWLEDGE_GRAPH) ?? KNOWLEDGE_GRAPH[0]!;

  if (id === "retention-stability") {
    const due = getDueReviewNodes(state, now);
    const firstDue = due[0];
    if (firstDue) {
      return toRecommendation(
        id,
        firstDue.node,
        `Lowest retention · ${Math.round(firstDue.retrievability * 100)}%`,
        "review",
      );
    }
    const mastered = KNOWLEDGE_GRAPH.filter(
      (node) => state.mastery[node.id]?.status === "mastered",
    );
    let lowest: KnowledgeNode | null = null;
    let lowestR = Infinity;
    for (const node of mastered) {
      const record = state.mastery[node.id];
      if (!record) continue;
      const r = retrievability(record, now);
      if (r < lowestR) {
        lowest = node;
        lowestR = r;
      }
    }
    if (lowest) {
      return toRecommendation(
        id,
        lowest,
        `Lowest retention · ${Math.round(lowestR * 100)}%`,
        "review",
      );
    }
    return toRecommendation(
      id,
      anyFrontier,
      `Next frontier · Tier ${TIER_ROMAN[anyFrontier.tier]}`,
      "study",
    );
  }

  if (id === "analytical-speed") {
    const byNode = new Map<string, { ms: number; count: number }>();
    for (const event of state.events) {
      const prev = byNode.get(event.nodeId) ?? { ms: 0, count: 0 };
      prev.ms += event.responseMs;
      prev.count += 1;
      byNode.set(event.nodeId, prev);
    }
    let slowest: KnowledgeNode | null = null;
    let slowestAvg = -1;
    for (const [nodeId, bucket] of byNode) {
      const node = getNode(nodeId);
      if (!node || bucket.count === 0) continue;
      const avg = bucket.ms / bucket.count;
      if (avg > slowestAvg) {
        slowest = node;
        slowestAvg = avg;
      }
    }
    if (slowest) {
      const record = state.mastery[slowest.id];
      const mode = record?.status === "mastered" ? "review" : "study";
      return toRecommendation(
        id,
        slowest,
        `Slowest practiced · ${Math.round(slowestAvg)}ms avg`,
        mode,
      );
    }
    return toRecommendation(
      id,
      anyFrontier,
      `Next frontier · Tier ${TIER_ROMAN[anyFrontier.tier]}`,
      "study",
    );
  }

  if (id === "calculus-readiness") {
    const track = calculusTrackStats(state);
    const bottleneckTier = track.bottleneck?.tier ?? 9;
    const trackPool = KNOWLEDGE_GRAPH.filter((node) =>
      (CALCULUS_TRACK_TIERS as readonly number[]).includes(node.tier),
    );
    const bottleneckPool = trackPool.filter((node) => node.tier === bottleneckTier);
    const frontier =
      firstFrontier(bottleneckPool) ?? firstFrontier(trackPool) ?? null;
    if (frontier) {
      return toRecommendation(
        id,
        frontier,
        `Next frontier · Tier ${TIER_ROMAN[frontier.tier]}`,
        "study",
      );
    }
    const weakest = weakestInPool(state, trackPool);
    if (weakest) {
      const record = state.mastery[weakest.id];
      const r = record ? Math.round(retrievability(record, now) * 100) : 0;
      return toRecommendation(id, weakest, `Lowest retention · ${r}%`, "review");
    }
    const firstTrack = trackPool[0] ?? anyFrontier;
    return toRecommendation(
      id,
      firstTrack,
      `Next frontier · Tier ${TIER_ROMAN[firstTrack.tier]}`,
      "study",
    );
  }

  const domains = id === "geometric-trig-insight" ? GEOMETRY_DOMAINS : ALGEBRA_DOMAINS;
  const pool = KNOWLEDGE_GRAPH.filter((node) => domains.includes(node.domain));
  const frontier = firstFrontier(pool);
  if (frontier) {
    return toRecommendation(
      id,
      frontier,
      `Next frontier · Tier ${TIER_ROMAN[frontier.tier]}`,
      "study",
    );
  }
  const weakest = weakestInPool(state, pool);
  if (weakest) {
    const record = state.mastery[weakest.id];
    const r = record ? Math.round(retrievability(record, now) * 100) : 0;
    return toRecommendation(id, weakest, `Lowest retention · ${r}%`, "review");
  }
  const fallback = pool[0] ?? anyFrontier;
  return toRecommendation(id, fallback, `Next frontier · Tier ${TIER_ROMAN[fallback.tier]}`, "study");
}
