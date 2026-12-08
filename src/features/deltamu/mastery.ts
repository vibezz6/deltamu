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

export function createInitialState(now = Date.now()): DeltaMuState {
  return {
    version: 1,
    dailyGoalXp: DEFAULT_DAILY_GOAL_XP,
    diagnosticCompletedAt: null,
    mastery: {},
    events: [],
    mistakeHistory: [],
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
 * Mastering or reviewing a downstream skill gives implicit memory reinforcement
 * to already-mastered prerequisite ancestors within hop depth 2.
 */
export function applyFireCredit(
  masteryMap: Record<string, NodeMastery>,
  nodeId: string,
  now = Date.now(),
): { mastery: Record<string, NodeMastery>; creditedNodeIds: string[] } {
  const ancestors = getAncestors(nodeId, 2);
  const next = { ...masteryMap };
  const creditedNodeIds: string[] = [];

  for (const { nodeId: ancId, depth } of ancestors) {
    const rec = next[ancId];
    if (!rec || rec.status !== "mastered") continue;

    const factor = depth === 1 ? 1.4 : 1.2;
    const newStability = Number(Math.min(180, Math.max(1, rec.stabilityDays) * factor).toFixed(2));
    const currentDue = rec.dueAt ?? now;
    const baseTime = Math.max(now, currentDue);
    const extraDays = Math.max(1, newStability - rec.stabilityDays);

    next[ancId] = {
      ...rec,
      stabilityDays: newStability,
      lastReviewedAt: now,
      dueAt: Math.round(baseTime + extraDays * DAY_MS * 0.6),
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
  },
): AttemptOutcome {
  const now = params.now ?? Date.now();
  const assisted = params.assisted === true;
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
  // Timed quiz miss on a mastered topic stays mastered and is due immediately.
  // Lesson, review, and not-yet-mastered misses keep the branches below.
  const quizMasteredMiss =
    params.kind === "quiz" && !params.correct && !assisted && wasMastered;

  if (params.correct) {
    reps += 1;
    if (assisted) {
      // Guided practice: +10, hard cap 99. Stability is untouched, mastered or not.
      if (!wasMastered) {
        masteryScore = Math.min(MASTERY_THRESHOLD - 1, masteryScore + 10);
      }
    } else if (wasMastered) {
      // Review / reinforcement
      const mult = fluency === "fast" ? 2.4 : fluency === "steady" ? 1.8 : 1.35;
      stabilityDays = Number(Math.min(180, Math.max(1, stabilityDays) * mult).toFixed(2));
      masteryScore = MASTERY_THRESHOLD;
    } else {
      // Learning drill: fast = +25 (4 to master), steady = +20 (5 to master), slow = +15
      const delta = fluency === "fast" ? 25 : fluency === "steady" ? 20 : 15;
      masteryScore = Math.min(MASTERY_THRESHOLD, masteryScore + delta);
      if (masteryScore >= MASTERY_THRESHOLD) {
        stabilityDays = fluency === "fast" ? 3 : fluency === "steady" ? 2 : 1.5;
      }
    }
  } else if (quizMasteredMiss) {
    lapses += 1;
    stabilityDays = 1;
    masteryScore = MASTERY_THRESHOLD;
  } else {
    lapses += 1;
    if (wasMastered) {
      // Lapse on review drops mastery slightly and resets stability to 1 day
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

  const dueAt = freezeSchedule
    ? prev.dueAt
    : quizMasteredMiss
      ? now
      : nowMastered
        ? Math.round(now + stabilityDays * DAY_MS)
        : Math.round(now + DAY_MS);

  const updatedNode: NodeMastery = {
    nodeId,
    status,
    masteryScore,
    stabilityDays,
    reps,
    lapses,
    lastReviewedAt: freezeSchedule
      ? prev.lastReviewedAt
      : quizMasteredMiss
        ? now - 2 * DAY_MS
        : now,
    dueAt,
    avgResponseMs,
    updatedAt: now,
    everMastered,
  };

  let nextMastery: Record<string, NodeMastery> = {
    ...state.mastery,
    [nodeId]: updatedNode,
  };

  let fireCreditedNodeIds: string[] = [];
  if (params.correct && !assisted && (newlyMastered || wasMastered)) {
    const fire = applyFireCredit(nextMastery, nodeId, now);
    nextMastery = fire.mastery;
    fireCreditedNodeIds = fire.creditedNodeIds;
  }

  // Unassisted lapse: pull fresh direct prerequisites due without unlocking drop.
  // status, score, reps, lapses, and everMastered stay put so dependents remain open.
  const rescuedNodeIds: string[] = [];
  if (wasMastered && !params.correct && !assisted) {
    for (const { nodeId: parentId, depth } of getAncestors(nodeId, 1)) {
      if (depth !== 1) continue;
      const rec = nextMastery[parentId];
      if (!rec || rec.status !== "mastered") continue;
      const notAlreadyDue =
        (rec.dueAt === null || rec.dueAt > now) && retrievability(rec, now) >= 0.78;
      if (!notAlreadyDue) continue;
      nextMastery = {
        ...nextMastery,
        [parentId]: {
          ...rec,
          stabilityDays: 1,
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

  const nextState: DeltaMuState = {
    ...state,
    mastery: nextMastery,
    events: [event, ...state.events].slice(0, 500),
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
