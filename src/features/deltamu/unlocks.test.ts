import { describe, expect, it } from "vitest";
import { getNodeStatus, getPrerequisites, KNOWLEDGE_GRAPH } from "./graph";
import type { DeltaMuState, NodeMastery } from "./types";
import {
  computeFogSummary,
  getHighestReachedTier,
  getMissingPrereqs,
  getNodeVisibility,
  getTierUnlockSummary,
  getUnlockHint,
} from "./unlocks";

function masteredRecord(nodeId: string): NodeMastery {
  return {
    nodeId,
    status: "mastered",
    masteryScore: 100,
    stabilityDays: 21,
    reps: 4,
    lapses: 0,
    lastReviewedAt: 1,
    dueAt: 2,
    avgResponseMs: 1000,
    updatedAt: 1,
    everMastered: true,
  };
}

function masteryFor(ids: readonly string[]): DeltaMuState["mastery"] {
  const mastery: DeltaMuState["mastery"] = {};
  for (const id of ids) mastery[id] = masteredRecord(id);
  return mastery;
}

/** Graph order, admitting a node only once every prerequisite is already in. */
function masterableOrder(): string[] {
  const chosen: string[] = [];
  const have = new Set<string>();
  let guard = 0;
  while (chosen.length < KNOWLEDGE_GRAPH.length && guard < KNOWLEDGE_GRAPH.length + 2) {
    guard += 1;
    let added = false;
    for (const node of KNOWLEDGE_GRAPH) {
      if (have.has(node.id)) continue;
      if (node.prerequisites.every((id) => have.has(id))) {
        chosen.push(node.id);
        have.add(node.id);
        added = true;
      }
    }
    if (!added) break;
  }
  return chosen;
}

describe("fog-of-war unlocks", () => {
  it("maps a fresh vault to 0/63 mastered, with +1 hop next-wave and +2 hop sealed", () => {
    const mastery: DeltaMuState["mastery"] = {};
    const fog = computeFogSummary(mastery);

    expect(fog.total).toBe(63);
    expect(fog.mastered).toBe(0);
    expect(fog.mastered + fog.frontier + fog.nextWave + fog.sealed).toBe(63);
    expect(Object.keys(fog.byNode)).toHaveLength(63);
    expect(fog.frontier).toBeGreaterThan(0);
    expect(fog.nextWave).toBeGreaterThan(0);
    expect(fog.sealed).toBeGreaterThan(0);
    expect(fog.highestReachedTier).toBe(1);

    expect(getNodeVisibility("place-value", mastery)).toBe("frontier");
    expect(getNodeVisibility("multi-digit-ops", mastery)).toBe("next-wave");
    expect(getNodeVisibility("integers-negatives", mastery)).toBe("next-wave");
    expect(getNodeVisibility("order-of-ops", mastery)).toBe("sealed");
    expect(getNodeVisibility("factors-multiples", mastery)).toBe("sealed");
    expect(getNodeVisibility("fraction-meaning", mastery)).toBe("sealed");
    expect(getNodeVisibility("not-a-node", mastery)).toBe("sealed");

    const tierOne = getTierUnlockSummary(1, mastery);
    expect(tierOne.total).toBe(5);
    expect(tierOne.mastered).toBe(0);
    expect(tierOne.frontier).toBe(1);
    expect(tierOne.nextWave).toBe(2);
    expect(tierOne.sealed).toBe(2);
    expect(tierOne.isTierReached).toBe(true);
    expect(tierOne.isTierSealed).toBe(false);

    const tierTen = getTierUnlockSummary(10, mastery);
    expect(tierTen.mastered).toBe(0);
    expect(tierTen.frontier).toBe(0);
    expect(tierTen.nextWave).toBe(0);
    expect(tierTen.sealed).toBe(tierTen.total);
    expect(tierTen.isTierReached).toBe(false);
    expect(tierTen.isTierSealed).toBe(true);
    expect(getHighestReachedTier(mastery)).toBe(1);
  });

  it("treats an in-progress unlocked node as frontier and does not mutate mastery", () => {
    const mastery: DeltaMuState["mastery"] = {
      "place-value": {
        ...masteredRecord("place-value"),
        status: "learning",
        masteryScore: 40,
        everMastered: false,
      },
    };
    const snapshot = JSON.stringify(mastery);
    expect(getNodeVisibility("place-value", mastery)).toBe("frontier");
    expect(getNodeVisibility("multi-digit-ops", mastery)).toBe("next-wave");
    expect(JSON.stringify(mastery)).toBe(snapshot);
  });

  it("opens the next hop when a prerequisite is mastered and keeps +2 hops sealed", () => {
    const mastery = masteryFor(["place-value"]);
    expect(getNodeVisibility("place-value", mastery)).toBe("mastered");
    expect(getNodeVisibility("multi-digit-ops", mastery)).toBe("frontier");
    expect(getNodeVisibility("integers-negatives", mastery)).toBe("frontier");
    expect(getNodeVisibility("order-of-ops", mastery)).toBe("next-wave");
    expect(getNodeVisibility("factors-multiples", mastery)).toBe("next-wave");
    expect(getNodeVisibility("fraction-meaning", mastery)).toBe("sealed");
    expect(getHighestReachedTier(mastery)).toBe(1);

    const reached = masteryFor(["place-value", "multi-digit-ops", "factors-multiples"]);
    expect(getNodeVisibility("fraction-meaning", reached)).toBe("frontier");
    expect(getHighestReachedTier(reached)).toBe(2);
    expect(getTierUnlockSummary(2, reached).isTierReached).toBe(true);
    expect(getTierUnlockSummary(2, reached).isTierSealed).toBe(false);
  });

  it("summarizes a 26/63 mid-journey vault", () => {
    const order = masterableOrder();
    expect(order).toHaveLength(63);
    const ids = order.slice(0, 26);
    const mastery = masteryFor(ids);
    const fog = computeFogSummary(mastery);

    expect(fog.total).toBe(63);
    expect(fog.mastered).toBe(26);
    expect(fog.frontier).toBeGreaterThan(0);
    expect(fog.sealed).toBeGreaterThan(0);
    expect(fog.mastered + fog.frontier + fog.nextWave + fog.sealed).toBe(63);

    const nextId = order[26]!;
    expect(getNodeVisibility(nextId, mastery)).toBe("frontier");
    expect(getMissingPrereqs(nextId, mastery)).toEqual([]);
    expect(fog.byNode[nextId]).toBe("frontier");
    expect(fog.highestReachedTier).toBe(getHighestReachedTier(mastery));
    expect(fog.highestReachedTier).toBeGreaterThanOrEqual(
      KNOWLEDGE_GRAPH.find((node) => node.id === nextId)!.tier,
    );

    const sealed = KNOWLEDGE_GRAPH.find((node) => fog.byNode[node.id] === "sealed");
    expect(sealed).toBeTruthy();
    expect(
      getPrerequisites(sealed!.id).some((node) => getNodeStatus(node.id, mastery) === "locked"),
    ).toBe(true);
  });

  it("clears the fog at 63/63", () => {
    const mastery = masteryFor(KNOWLEDGE_GRAPH.map((node) => node.id));
    const fog = computeFogSummary(mastery);
    expect(fog.total).toBe(63);
    expect(fog.mastered).toBe(63);
    expect(fog.frontier).toBe(0);
    expect(fog.nextWave).toBe(0);
    expect(fog.sealed).toBe(0);
    expect(fog.highestReachedTier).toBe(10);
    expect(getHighestReachedTier(mastery)).toBe(10);

    const tierTen = getTierUnlockSummary(10, mastery);
    expect(tierTen.total).toBe(3);
    expect(tierTen.mastered).toBe(3);
    expect(tierTen.isTierReached).toBe(true);
    expect(tierTen.isTierSealed).toBe(false);
    expect(getUnlockHint("eigenvalues-transformations", mastery)).toBe("Unlocked");
  });

  it("names one, two, and many missing prerequisites", () => {
    const mastery: DeltaMuState["mastery"] = {};
    expect(getMissingPrereqs("place-value", mastery)).toEqual([]);
    expect(getUnlockHint("place-value", mastery)).toBe("Unlocked");

    const one = getMissingPrereqs("multi-digit-ops", mastery);
    expect(one.map((node) => node.id)).toEqual(["place-value"]);
    expect(getUnlockHint("multi-digit-ops", mastery)).toBe("Master Place Value to unlock");

    const two = getMissingPrereqs("decimal-place-ops", mastery);
    expect(two.map((node) => node.shortTitle)).toEqual(["Place Value", "Fractions Meaning"]);
    expect(getUnlockHint("decimal-place-ops", mastery)).toBe(
      "Master Place Value & Fractions Meaning to unlock",
    );

    const many = getMissingPrereqs("limits-continuity", mastery);
    expect(many).toHaveLength(3);
    expect(getUnlockHint("limits-continuity", mastery)).toBe(
      "Master Radicals & Rationals + 2 prerequisites to unlock",
    );

    const partial = masteryFor(["place-value"]);
    expect(getMissingPrereqs("decimal-place-ops", partial).map((node) => node.id)).toEqual([
      "fraction-meaning",
    ]);
    expect(getUnlockHint("decimal-place-ops", partial)).toBe("Master Fractions Meaning to unlock");
    expect(getMissingPrereqs("not-a-node", mastery)).toEqual([]);
  });
});
