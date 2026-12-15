import { getAncestors, getNode } from "./graph";
import type {
  DeltaMuState,
  FluencyBand,
  NodeMastery,
  StudyEvent,
} from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

export const MASTERY_THRESHOLD = 100;
export const DEFAULT_DAILY_GOAL_XP = 50;
/** Single unified retention floor shared by mastery scheduling, due queues, and FireHorizon. */
export const REVIEW_RETRIEVABILITY_FLOOR = 0.75;

/** Compute exact `dueAt` timestamp where `R(t) = exp(-t / S)` crosses `REVIEW_RETRIEVABILITY_FLOOR`. */
export function dueAtFromStability(lastReviewedAt: number, stabilityDays: number): number {
  const daysUntilDue = -Math.max(1, stabilityDays) * Math.log(REVIEW_RETRIEVABILITY_FLOOR);
  return Math.round(lastReviewedAt + Math.max(0.25, daysUntilDue) * DAY_MS);
}

export function createInitialState(now = Date.now()): DeltaMuState {
  return {
    version: 1,
    dailyGoalXp: DEFAULT_DAILY_GOAL_XP,
    diagnosticCompletedAt: null,
    mastery: {},
    events: [],
    mistakeHistory: [],
    lifetimeXp: 0,
    earnedBadges: {},
    updatedAt: now,
  };
}

export function classifyFluency(
  responseMs: number,
  targetSeconds: number,
): FluencyBand {
  const targetMs = Math.max(5, targetSeconds) * 1000;
  if (responseMs <= targetMs) return "fast";
  if (responseMs <= targetMs * 1.8) return "steady";
  return "slow";
}

/**
 * Exponential forgetting curve retrievability R in [0, 1].
 * R = exp(-elapsedDays / max(1, stabilityDays)).
 */
export function retrievability(
  node: NodeMastery | undefined,
  now = Date.now(),
): number {
  if (!node || !node.lastReviewedAt || node.status !== "mastered") return 1;
  const elapsedDays = Math.max(0, (now - node.lastReviewedAt) / DAY_MS);
  const stability = Math.max(1, node.stabilityDays);
  return Math.exp(-elapsedDays / stability);
}

/**
 * FIRe (Fractional Implicit Repetition):
 * Mastering or reviewing a downstream skill gives fractional memory reinforcement
 * to already-mastered prerequisite ancestors within hop depth 2.
 * Advances `lastReviewedAt` fractionally so deeply decayed ancestors get genuine lift
 * without snapping blindly to 100%.
 */
export function applyFireCredit(
  masteryMap: Record<string, NodeMastery>,
  nodeId: string,
  now = Date.now(),
  creditWeight = 1,
): { mastery: Record<string, NodeMastery>; creditedNodeIds: string[] } {
  const weight = Math.min(1, Math.max(0.1, creditWeight));
  const ancestors = getAncestors(nodeId, 2);
  const next = { ...masteryMap };
  const creditedNodeIds: string[] = [];

  for (const { nodeId: ancId, depth } of ancestors) {
    const rec = next[ancId];
    if (!rec || rec.status !== "mastered") continue;

    const baseFactor = depth === 1 ? 1.4 : 1.2;
    const factor = 1 + (baseFactor - 1) * weight;
    const newStability = Number(Math.min(180, Math.max(1, rec.stabilityDays) * factor).toFixed(2));

    const prevReviewed = rec.lastReviewedAt ?? now;
    const elapsed = Math.max(0, now - prevReviewed);
    const refreshFraction = (depth === 1 ? 0.65 : 0.4) * weight;
    const nextLastReviewedAt =
      elapsed > 0 ? Math.round(prevReviewed + elapsed * refreshFraction) : now;
    const computedDue = dueAtFromStability(nextLastReviewedAt, newStability);
    const currentDue = rec.dueAt ?? now;

    next[ancId] = {
      ...rec,
      stabilityDays: newStability,
      lastReviewedAt: nextLastReviewedAt,
      dueAt: Math.max(currentDue, computedDue),
      updatedAt: now,
    };
    creditedNodeIds.push(ancId);
  }

  return { mastery: next, creditedNodeIds };
}

export interface AttemptOutcome {
  state: DeltaMuState;
  updatedNode: NodeMastery;
  newlyMastered: boolean;
  fluency: FluencyBand;
  xpEarned: number;
  fireCreditedNodeIds: string[];
  /** Direct prerequisites pulled due after an unassisted lapse. Empty otherwise. */
  rescuedNodeIds: string[];
}

export function recordAttempt(
  state: DeltaMuState,
  nodeId: string,
  params: {
    correct: boolean;
    responseMs: number;
    kind: StudyEvent["kind"];
    now?: number;
    /** Guided walkthrough. A correct assisted solve cannot reach mastery or extend a review. */
    assisted?: boolean;
    /** Weight for multi-question single-node reviews (e.g. 1/3) so stability doesn't explode 13.8x in 45s. */
    reviewWeight?: number;
  },
): AttemptOutcome {
  const now = params.now ?? Date.now();
  const assisted = params.assisted === true;
  const reviewWeight = Math.min(1, Math.max(0.2, params.reviewWeight ?? 1));
  const nodeDef = getNode(nodeId);
  const targetSec = nodeDef?.targetSeconds ?? 24;
  const fluency = classifyFluency(params.responseMs, targetSec);

  const prevRecord = state.mastery[nodeId];
  const wasMastered = prevRecord?.status === "mastered";
  const prev: NodeMastery = prevRecord ?? {
    nodeId,
    status: "learning",
    masteryScore: 0,
    stabilityDays: 1,
    reps: 0,
    lapses: 0,
    lastReviewedAt: null,
    dueAt: null,
    avgResponseMs: null,
    updatedAt: now,
  };

  let masteryScore = prev.masteryScore;
  let stabilityDays = prev.stabilityDays;
  let reps = prev.reps;
  let lapses = prev.lapses;
  let needsRepair = prev.needsRepair ?? false;

  // Mastered lapse during timed quiz OR spaced review stays mastered (so downstream
  // frontier never re-locks!) while marking needsRepair and pulling it due immediately.
  const preserveMasteredLapse =
    (params.kind === "quiz" || params.kind === "review") &&
    !params.correct &&
    wasMastered;

  if (params.correct) {
    reps += 1;
    if (assisted) {
      // Guided practice: +10, hard cap 99. Stability is untouched, mastered or not.
      if (!wasMastered) {
        masteryScore = Math.min(MASTERY_THRESHOLD - 1, masteryScore + 10);
      }
    } else if (wasMastered) {
      // Spacing-aware review reinforcement: prevent 13.8x explosion across multi-Q single-node reviews
      // and throttle spam reviews when memory is still near 100%.
      const rBefore = retrievability(prev, now);
      const baseMult = fluency === "fast" ? 2.4 : fluency === "steady" ? 1.8 : 1.35;
      const spacingScale = rBefore >= 0.98 && !prev.needsRepair ? 0.15 : 1;
      const effectiveMult = Math.pow(1 + (baseMult - 1) * spacingScale, reviewWeight);
      stabilityDays = Number(
        Math.min(180, Math.max(1, stabilityDays) * effectiveMult).toFixed(2),
      );
      masteryScore = MASTERY_THRESHOLD;
      needsRepair = false;
    } else {
      // Learning drill: fast = +25 (4 to master), steady = +20 (5 to master), slow = +15
      const delta = fluency === "fast" ? 25 : fluency === "steady" ? 20 : 15;
      masteryScore = Math.min(MASTERY_THRESHOLD, masteryScore + delta);
      if (masteryScore >= MASTERY_THRESHOLD) {
        stabilityDays = fluency === "fast" ? 3 : fluency === "steady" ? 2 : 1.5;
        needsRepair = false;
      }
    }
  } else if (preserveMasteredLapse) {
    lapses += 1;
    stabilityDays = Number(Math.max(1, stabilityDays * 0.4).toFixed(2));
    masteryScore = MASTERY_THRESHOLD;
    needsRepair = true;
  } else {
    lapses += 1;
    if (wasMastered) {
      stabilityDays = 1;
      masteryScore = 80;
    } else {
      masteryScore = Math.max(0, masteryScore - 15);
    }
  }

  const nowMastered = masteryScore >= MASTERY_THRESHOLD;
  const status: NodeMastery["status"] = nowMastered ? "mastered" : "learning";
  const newlyMastered = !wasMastered && nowMastered;
  const everMastered = Boolean(prev.everMastered || nowMastered);
  // A guided correct review must not push the next due date forward.
  const freezeSchedule = assisted && params.correct && wasMastered;

  const avgResponseMs = freezeSchedule
    ? prev.avgResponseMs
    : prev.avgResponseMs === null
      ? Math.round(params.responseMs)
      : Math.round(prev.avgResponseMs * 0.7 + params.responseMs * 0.3);

  const lastReviewedAt = freezeSchedule
    ? prev.lastReviewedAt
    : preserveMasteredLapse
      ? now - 2 * DAY_MS
      : now;

  const dueAt = freezeSchedule
    ? prev.dueAt
    : preserveMasteredLapse
      ? now
      : nowMastered
        ? dueAtFromStability(now, stabilityDays)
        : Math.round(now + DAY_MS);

  const updatedNode: NodeMastery = {
    nodeId,
    status,
    masteryScore,
    stabilityDays,
    reps,
    lapses,
    lastReviewedAt,
    dueAt,
    avgResponseMs,
    updatedAt: now,
    everMastered,
    ...(needsRepair ? { needsRepair: true } : {}),
  };

  let nextMastery: Record<string, NodeMastery> = {
    ...state.mastery,
    [nodeId]: updatedNode,
  };

  let fireCreditedNodeIds: string[] = [];
  if (params.correct && !assisted && (newlyMastered || wasMastered)) {
    const fire = applyFireCredit(nextMastery, nodeId, now, reviewWeight);
    nextMastery = fire.mastery;
    fireCreditedNodeIds = fire.creditedNodeIds;
  }

  // Unassisted lapse: pull fresh direct prerequisites due without dropping mastery.
  // Keep status, score, reps, lapses, and everMastered intact so dependents stay open.
  const rescuedNodeIds: string[] = [];
  if (wasMastered && !params.correct && !assisted) {
    for (const { nodeId: parentId, depth } of getAncestors(nodeId, 1)) {
      if (depth !== 1) continue;
      const rec = nextMastery[parentId];
      if (!rec || rec.status !== "mastered") continue;
      const notAlreadyDue =
        (rec.dueAt === null || rec.dueAt > now) &&
        retrievability(rec, now) >= REVIEW_RETRIEVABILITY_FLOOR;
      if (!notAlreadyDue) continue;
      nextMastery = {
        ...nextMastery,
        [parentId]: {
          ...rec,
          stabilityDays: Number(Math.max(1, rec.stabilityDays * 0.5).toFixed(2)),
          lastReviewedAt: now - 2 * DAY_MS,
          dueAt: now,
          updatedAt: now,
        },
      };
      rescuedNodeIds.push(parentId);
    }
  }

  let xpEarned = 0;
  if (params.correct) {
    if (assisted) {
      xpEarned = 2;
    } else {
      xpEarned = params.kind === "review" ? 6 : 4;
      if (fluency === "fast") xpEarned += 1;
      if (newlyMastered && !prev.everMastered) {
        xpEarned += nodeDef?.xpValue ?? 15;
      }
    }
  }

  const event: StudyEvent = {
    id: `ev-${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    nodeId,
    kind: params.kind,
    correct: params.correct,
    responseMs: Math.round(params.responseMs),
    fluency,
    xpEarned,
    createdAt: now,
  };

  const eventsXpSum = state.events.reduce((sum, ev) => sum + ev.xpEarned, 0);
  const lifetimeXp = Math.max(state.lifetimeXp ?? 0, eventsXpSum) + xpEarned;

  const nextState: DeltaMuState = {
    ...state,
    mastery: nextMastery,
    events: [event, ...state.events].slice(0, 500),
    lifetimeXp,
    earnedBadges: state.earnedBadges ? { ...state.earnedBadges } : {},
    updatedAt: now,
  };

  return {
    state: nextState,
    updatedNode,
    newlyMastered,
    fluency,
    xpEarned,
    fireCreditedNodeIds,
    rescuedNodeIds,
  };
}
