import {
  CALCULUS_TRACK_TIERS,
  KNOWLEDGE_GRAPH,
  TIER_LABELS,
} from "./graph";
import { retrievability } from "./mastery";
import { activeMistakeSlips } from "./storage";
import { calculusTrackStats, getDailyStats, getDueReviewNodes } from "./taskFeed";
import type { DeltaMuState, MathDomain, StudyEvent } from "./types";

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

  const badges: OperativeBadge[] = [
    {
      id: "diagnostic-calibrated",
      label: "Diagnostic Calibrated",
      detail:
        state.diagnosticCompletedAt != null
          ? "Placement diagnostic is on record."
          : "Run the placement diagnostic to calibrate your frontier.",
      earned: state.diagnosticCompletedAt != null,
    },
    {
      id: "foundations-cleared",
      label: "Foundations Cleared",
      detail: foundations
        ? `${foundations.mastered} / ${foundations.total} Tier 1 topics mastered.`
        : "Tier 1 is not on this graph.",
      earned: Boolean(foundationsCleared),
    },
    {
      id: "streak-orbit",
      label: "Streak Orbit",
      detail: `${stats.streakDays} active day${stats.streakDays === 1 ? "" : "s"} in the current streak.`,
      earned: stats.streakDays >= 7,
    },
    {
      id: "fire-steward",
      label: "FIRe Steward",
      detail: fireSteward
        ? "A mastered topic has been reinforced past its first stability."
        : "Review a mastered topic to raise its stability past 3 days.",
      earned: fireSteward,
    },
    {
      id: "slip-free",
      label: "Slip Free",
      detail:
        openSlipCount === 0
          ? "No open mistake slips."
          : `${openSlipCount} open slip${openSlipCount === 1 ? "" : "s"} still named.`,
      earned: studied && openSlipCount === 0,
    },
    {
      id: "calculus-singularity",
      label: "Calculus Singularity",
      detail: `${track.mastered} / ${track.total} calculus-track topics mastered.`,
      earned: calculusComplete,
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
