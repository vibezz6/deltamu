import {
  getAncestors,
  getFrontierNodes,
  getNode,
  getNodesByTier,
  KNOWLEDGE_GRAPH,
  TIER_LABELS,
} from "./graph";
import {
  classifyFluency,
  dueAtFromStability,
  MASTERY_THRESHOLD,
} from "./mastery";
import {
  ALL_TIERS,
  MAX_TIER,
  type DeltaMuState,
  type DiagnosticAnswerRecord,
  type DiagnosticResult,
  type MathTier,
  type NodeMastery,
} from "./types";

export const DIAGNOSTIC_MAX_QUESTIONS = 10;

export interface DiagnosticEngineState {
  currentTier: MathTier;
  askedNodeIds: string[];
  records: DiagnosticAnswerRecord[];
  done: boolean;
}

const TIER_SEED_ORDER: Record<MathTier, string[]> = {
  1: ["multi-digit-ops", "order-of-ops", "factors-multiples", "integers-negatives", "place-value"],
  2: ["fraction-add-sub", "decimal-place-ops", "signed-arithmetic", "fraction-meaning", "fraction-mul-div", "fractions-decimals-conv"],
  3: ["percent-basics", "ratios-rates", "proportions", "percent-change", "word-problem-modeling"],
  4: ["algebra-expressions", "like-terms-distributive", "exponents-roots", "integer-exponents", "scientific-notation"],
  5: ["two-step-equations", "one-step-equations", "slope-intercept", "multi-step-equations", "linear-inequalities", "linear-systems", "factoring-quadratics", "graphing-lines", "graphing-systems"],
  6: ["perimeter-area", "angles-triangles", "stats-probability", "circles", "pythagorean-theorem", "distance-midpoint", "parallel-transversals", "right-triangle-trig", "similar-triangles", "surface-area-volume"],
  7: ["quadratic-formula", "polynomial-operations", "exponentials-logarithms", "rational-radical-expressions", "complex-numbers", "sequences-series"],
  8: ["unit-circle-radians", "trig-identities-equations", "function-composition-inverses", "vectors-polar-intro", "domain-range-asymptotes"],
  9: ["derivatives-power-chain", "product-quotient-rules", "implicit-logarithmic-diff", "lhopital-indeterminate-limits", "limits-continuity", "derivative-applications", "definite-integrals", "u-substitution-integrals", "related-rates-optimization"],
  10: ["determinants-inverses", "matrix-operations", "eigenvalues-transformations"],
};

export function createDiagnosticSession(): DiagnosticEngineState {
  return {
    currentTier: 3,
    askedNodeIds: [],
    records: [],
    done: false,
  };
}

export function pickNextDiagnosticNodeId(
  engine: DiagnosticEngineState,
): string | null {
  if (engine.done || engine.records.length >= DIAGNOSTIC_MAX_QUESTIONS) {
    return null;
  }

  const asked = new Set(engine.askedNodeIds);
  const candidates = TIER_SEED_ORDER[engine.currentTier] ?? [];
  for (const id of candidates) {
    if (!asked.has(id)) return id;
  }

  // Search nearby tiers outward if current tier exhausted
  for (let delta = 1; delta <= MAX_TIER - 1; delta++) {
    for (const dir of [-1, 1] as const) {
      const t = (engine.currentTier + delta * dir) as MathTier;
      if (t >= 1 && t <= MAX_TIER) {
        for (const id of TIER_SEED_ORDER[t]) {
          if (!asked.has(id)) return id;
        }
      }
    }
  }
  return null;
}

export function advanceDiagnostic(
  engine: DiagnosticEngineState,
  nodeId: string,
  params: { correct: boolean; skipped?: boolean; responseMs: number },
): DiagnosticEngineState {
  const node = getNode(nodeId);
  const tier = node?.tier ?? engine.currentTier;
  const targetSec = node?.targetSeconds ?? 24;

  let outcome: DiagnosticAnswerRecord["outcome"];
  if (params.skipped) {
    outcome = "skipped";
  } else if (params.correct) {
    const fluency = classifyFluency(params.responseMs, targetSec);
    outcome = fluency === "slow" ? "correct-slow" : "correct-fast";
  } else {
    outcome = "incorrect";
  }

  const nextRecords = [
    ...engine.records,
    { nodeId, tier, outcome, responseMs: params.responseMs },
  ];
  const nextAsked = [...engine.askedNodeIds, nodeId];

  // Adaptive tier adjustment
  let nextTier = engine.currentTier;
  if (outcome === "correct-fast") {
    nextTier = Math.min(MAX_TIER, engine.currentTier + 1) as MathTier;
  } else if (outcome === "correct-slow") {
    // Stay or step up if already passed 2 in current tier
    const sameTierPasses = nextRecords.filter(
      (r) =>
        r.tier === engine.currentTier &&
        (r.outcome === "correct-fast" || r.outcome === "correct-slow"),
    ).length;
    if (sameTierPasses >= 2) {
      nextTier = Math.min(MAX_TIER, engine.currentTier + 1) as MathTier;
    }
  } else {
    nextTier = Math.max(1, engine.currentTier - 1) as MathTier;
  }

  const done =
    nextRecords.length >= DIAGNOSTIC_MAX_QUESTIONS ||
    (nextRecords.length >= 6 &&
      nextRecords.slice(-2).every((r) => r.tier === 1 && (r.outcome === "incorrect" || r.outcome === "skipped")));

  return {
    currentTier: nextTier,
    askedNodeIds: nextAsked,
    records: nextRecords,
    done,
  };
}

/**
 * Translate diagnostic responses into Knowledge Graph mastery:
 * - Passed nodes + their transitive ancestors are marked mastered (unless explicitly missed/skipped).
 * - If a node was missed/skipped, neither it nor its dependents are auto-mastered.
 * - Additionally, if the learner passed Tier T cleanly without misses at or below T,
 *   foundational Tier < T nodes without misses get credit so placement isn't tedious.
 */
export function applyDiagnosticToState(
  state: DeltaMuState,
  records: DiagnosticAnswerRecord[],
  now = Date.now(),
): { state: DeltaMuState; result: DiagnosticResult } {
  const failedOrSkipped = new Set(
    records
      .filter((r) => r.outcome === "incorrect" || r.outcome === "skipped")
      .map((r) => r.nodeId),
  );
  const passed = new Set(
    records
      .filter((r) => r.outcome === "correct-fast" || r.outcome === "correct-slow")
      .map((r) => r.nodeId),
  );

  // Collect all ancestors of passed nodes, respecting failedOrSkipped blocks
  const credited = new Set<string>();
  for (const id of passed) {
    if (failedOrSkipped.has(id)) continue;
    credited.add(id);
    for (const anc of getAncestors(id)) {
      if (!failedOrSkipped.has(anc.nodeId)) {
        credited.add(anc.nodeId);
      }
    }
  }

  // Also credit lower-tier nodes strictly below the lowest failed tier
  const failedTiers = records
    .filter((r) => r.outcome === "incorrect" || r.outcome === "skipped")
    .map((r) => r.tier);
  const minFailedTier = failedTiers.length > 0 ? Math.min(...failedTiers) : MAX_TIER + 1;
  const maxPassedTier = Math.max(
    0,
    ...records
      .filter((r) => r.outcome === "correct-fast" || r.outcome === "correct-slow")
      .map((r) => r.tier),
  );

  const byTier = getNodesByTier();
  for (const t of ALL_TIERS) {
    if (t < minFailedTier && t <= maxPassedTier) {
      for (const n of byTier[t]) {
        if (!failedOrSkipped.has(n.id)) {
          credited.add(n.id);
        }
      }
    }
  }

  // Enforce strict prerequisite closure: a node can only be credited if ALL its prereqs are credited
  let changed = true;
  while (changed) {
    changed = false;
    for (const id of [...credited]) {
      const node = getNode(id);
      if (!node) continue;
      if (node.prerequisites.some((pid) => !credited.has(pid))) {
        credited.delete(id);
        changed = true;
      }
    }
  }

  const recordByNode = new Map(records.map((r) => [r.nodeId, r]));
  const nextMastery: Record<string, NodeMastery> = { ...state.mastery };
  for (const id of credited) {
    const existing = nextMastery[id];
    if (existing?.status === "mastered") continue;
    const directRecord = recordByNode.get(id);
    const stabilityDays = directRecord?.outcome === "correct-slow" ? 3 : 7;
    nextMastery[id] = {
      nodeId: id,
      status: "mastered",
      masteryScore: MASTERY_THRESHOLD,
      stabilityDays,
      reps: Math.max(1, existing?.reps ?? 1),
      lapses: existing?.lapses ?? 0,
      lastReviewedAt: now,
      dueAt: dueAtFromStability(now, stabilityDays),
      avgResponseMs: directRecord?.responseMs ?? existing?.avgResponseMs ?? null,
      updatedAt: now,
      everMastered: true,
    };
  }

  // Mark explicitly failed/skipped mastered items as learning (80%) for review rather than erasing history
  for (const id of failedOrSkipped) {
    const existing = nextMastery[id];
    if (existing?.status === "mastered") {
      nextMastery[id] = {
        ...existing,
        status: "learning",
        masteryScore: 80,
        stabilityDays: 1,
        dueAt: now,
        updatedAt: now,
        everMastered: true,
      };
    }
  }

  const frontierNodes = getFrontierNodes(nextMastery);
  const masteredNodeIds = KNOWLEDGE_GRAPH.filter(
    (n) => nextMastery[n.id]?.status === "mastered",
  ).map((n) => n.id);

  const firstAward = state.diagnosticCompletedAt === null;
  const diagnosticXp = firstAward ? 25 : 0;
  const diagnosticAnchorNode =
    records[records.length - 1]?.nodeId ?? frontierNodes[0]?.id ?? "place-value";
  const diagnosticEvent =
    diagnosticXp > 0
      ? {
          id: `ev-diag-${now.toString(36)}`,
          nodeId: diagnosticAnchorNode,
          kind: "diagnostic" as const,
          correct: true,
          responseMs: Math.round(
            records.reduce((sum, r) => sum + r.responseMs, 0) / Math.max(1, records.length),
          ),
          fluency: "steady" as const,
          xpEarned: diagnosticXp,
          createdAt: now,
        }
      : null;
  const prevEventsXp = state.events.reduce((sum, ev) => sum + ev.xpEarned, 0);
  const nextLifetimeXp = Math.max(state.lifetimeXp ?? 0, prevEventsXp) + diagnosticXp;

  const nextState: DeltaMuState = {
    ...state,
    diagnosticCompletedAt: now,
    mastery: nextMastery,
    events: diagnosticEvent
      ? [diagnosticEvent, ...state.events].slice(0, 500)
      : state.events,
    lifetimeXp: nextLifetimeXp,
    earnedBadges: {
      ...(state.earnedBadges ?? {}),
      "diagnostic-calibrated": state.earnedBadges?.["diagnostic-calibrated"] ?? now,
    },
    updatedAt: now,
  };

  return {
    state: nextState,
    result: {
      completedAt: now,
      masteredNodeIds,
      frontierNodeIds: frontierNodes.map((n) => n.id),
      records,
    },
  };
}

export interface PlacementTierRow {
  tier: MathTier;
  label: string;
  creditedCount: number;
  totalCount: number;
}

export interface PlacementFrontierItem {
  id: string;
  title: string;
  tier: MathTier;
}

export interface PlacementSummary {
  answeredCount: number;
  correctCount: number;
  maxQuestions: number;
  totalNodes: number;
  creditedCount: number;
  tiers: PlacementTierRow[];
  frontier: PlacementFrontierItem[];
}

/** Short tier name from `TIER_LABELS`, so a row can read "Tier 1 · Foundations". */
function placementTierLabel(tier: MathTier): string {
  const title = TIER_LABELS[tier].title;
  const prefix = `Tier ${tier} · `;
  return title.startsWith(prefix) ? title.slice(prefix.length) : title;
}

export function summarizePlacement(result: DiagnosticResult): PlacementSummary {
  const answeredCount = result.records.length;
  const correctCount = result.records.filter(
    (r) => r.outcome === "correct-fast" || r.outcome === "correct-slow",
  ).length;
  const masteredSet = new Set(result.masteredNodeIds);
  const byTier = getNodesByTier();
  const tiers = ALL_TIERS.map((tier) => {
    const nodes = byTier[tier];
    const creditedCount = nodes.filter((n) => masteredSet.has(n.id)).length;
    return {
      tier,
      label: placementTierLabel(tier),
      creditedCount,
      totalCount: nodes.length,
    };
  });
  const creditedCount = tiers.reduce((sum, row) => sum + row.creditedCount, 0);

  const seen = new Set<string>();
  const frontier: PlacementFrontierItem[] = [];
  for (const id of result.frontierNodeIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    const node = getNode(id);
    if (!node) continue;
    frontier.push({ id: node.id, title: node.title, tier: node.tier });
  }
  frontier.sort((a, b) => a.tier - b.tier);

  return {
    answeredCount,
    correctCount,
    maxQuestions: DIAGNOSTIC_MAX_QUESTIONS,
    totalNodes: KNOWLEDGE_GRAPH.length,
    creditedCount,
    tiers,
    frontier,
  };
}
