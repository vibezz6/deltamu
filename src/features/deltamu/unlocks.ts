import { getNodeStatus, getPrerequisites, KNOWLEDGE_GRAPH } from "./graph";
import type { DeltaMuState, KnowledgeNode, MathTier } from "./types";

/** Fog-of-war band for one knowledge node. Derived only from mastery + the graph. */
export type NodeVisibility = "mastered" | "frontier" | "next-wave" | "sealed";

export interface TierUnlockSummary {
  tier: MathTier;
  total: number;
  mastered: number;
  frontier: number;
  nextWave: number;
  sealed: number;
  /** True when the tier has a mastered or frontier node, or it is Tier 1. */
  isTierReached: boolean;
  /** True when the tier has no mastered, frontier, or next-wave nodes. */
  isTierSealed: boolean;
}

export interface FogSummary {
  total: number;
  mastered: number;
  frontier: number;
  nextWave: number;
  sealed: number;
  highestReachedTier: MathTier;
  byNode: Record<string, NodeVisibility>;
}

/**
 * Visibility is a pure function of mastery status and one prerequisite hop.
 * Mastered and frontier come from `getNodeStatus`. A locked node is next-wave
 * when every direct prerequisite is mastered or frontier, and sealed when any
 * prerequisite is itself locked (+2 or more hops).
 */
export function getNodeVisibility(
  nodeId: string,
  mastery: DeltaMuState["mastery"],
): NodeVisibility {
  const status = getNodeStatus(nodeId, mastery);
  if (status === "mastered") return "mastered";
  if (status === "available" || status === "learning") return "frontier";

  const prerequisites = getPrerequisites(nodeId);
  if (prerequisites.length === 0) return "sealed";

  const blocked = prerequisites.some((node) => {
    const prerequisiteStatus = getNodeStatus(node.id, mastery);
    return prerequisiteStatus !== "mastered" && prerequisiteStatus !== "available" && prerequisiteStatus !== "learning";
  });
  return blocked ? "sealed" : "next-wave";
}

/** Direct prerequisites that are not yet mastered. */
export function getMissingPrereqs(
  nodeId: string,
  mastery: DeltaMuState["mastery"],
): KnowledgeNode[] {
  return getPrerequisites(nodeId).filter((node) => getNodeStatus(node.id, mastery) !== "mastered");
}

/** Concise copy naming the direct prerequisites still standing in the way. */
export function getUnlockHint(nodeId: string, mastery: DeltaMuState["mastery"]): string {
  const missing = getMissingPrereqs(nodeId, mastery);
  if (missing.length === 0) return "Unlocked";
  if (missing.length === 1) return `Master ${missing[0]!.shortTitle} to unlock`;
  if (missing.length === 2) {
    return `Master ${missing[0]!.shortTitle} & ${missing[1]!.shortTitle} to unlock`;
  }
  return `Master ${missing[0]!.shortTitle} + ${missing.length - 1} prerequisites to unlock`;
}

export function getTierUnlockSummary(
  tier: MathTier,
  mastery: DeltaMuState["mastery"],
): TierUnlockSummary {
  const nodes = KNOWLEDGE_GRAPH.filter((node) => node.tier === tier);
  let mastered = 0;
  let frontier = 0;
  let nextWave = 0;
  let sealed = 0;
  for (const node of nodes) {
    const visibility = getNodeVisibility(node.id, mastery);
    if (visibility === "mastered") mastered += 1;
    else if (visibility === "frontier") frontier += 1;
    else if (visibility === "next-wave") nextWave += 1;
    else sealed += 1;
  }
  return {
    tier,
    total: nodes.length,
    mastered,
    frontier,
    nextWave,
    sealed,
    isTierReached: tier === 1 || mastered > 0 || frontier > 0,
    isTierSealed: mastered === 0 && frontier === 0 && nextWave === 0,
  };
}

/** Highest tier with a mastered or frontier node. Tier 1 is always the floor. */
export function getHighestReachedTier(mastery: DeltaMuState["mastery"]): MathTier {
  let highest: MathTier = 1;
  for (const node of KNOWLEDGE_GRAPH) {
    const visibility = getNodeVisibility(node.id, mastery);
    if ((visibility === "mastered" || visibility === "frontier") && node.tier > highest) {
      highest = node.tier;
    }
  }
  return highest;
}

export function computeFogSummary(mastery: DeltaMuState["mastery"]): FogSummary {
  const byNode: Record<string, NodeVisibility> = {};
  let mastered = 0;
  let frontier = 0;
  let nextWave = 0;
  let sealed = 0;
  for (const node of KNOWLEDGE_GRAPH) {
    const visibility = getNodeVisibility(node.id, mastery);
    byNode[node.id] = visibility;
    if (visibility === "mastered") mastered += 1;
    else if (visibility === "frontier") frontier += 1;
    else if (visibility === "next-wave") nextWave += 1;
    else sealed += 1;
  }
  return {
    total: KNOWLEDGE_GRAPH.length,
    mastered,
    frontier,
    nextWave,
    sealed,
    highestReachedTier: getHighestReachedTier(mastery),
    byNode,
  };
}
