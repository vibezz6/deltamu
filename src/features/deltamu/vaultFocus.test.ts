import { describe, expect, it } from "vitest";
import { DOMAIN_LABELS, getNode, KNOWLEDGE_GRAPH } from "./graph";
import { createInitialState, retrievability } from "./mastery";
import type { KnowledgeNode, NodeMastery } from "./types";
import { freshnessLabel, pickVaultNext, vaultQueryMatches } from "./vaultFocus";

const DAY = 86_400_000;

function masteredRecord(
  nodeId: string,
  now: number,
  overrides: Partial<NodeMastery> = {},
): NodeMastery {
  return {
    nodeId,
    status: "mastered",
    masteryScore: 100,
    stabilityDays: 30,
    reps: 4,
    lapses: 0,
    lastReviewedAt: now,
    dueAt: now + 10 * DAY,
    avgResponseMs: 4000,
    updatedAt: now,
    ...overrides,
  };
}

describe("pickVaultNext", () => {
  it("asks for the placement diagnostic when the learner is unplaced and has fewer than 3 mastered topics", () => {
    const now = 5_000_000_000;
    const state = createInitialState(now);
    state.diagnosticCompletedAt = null;
    state.mastery["place-value"] = masteredRecord("place-value", now);
    state.mastery["multi-digit-ops"] = masteredRecord("multi-digit-ops", now);

    expect(pickVaultNext(state, now)).toEqual({ kind: "diagnostic", nodeId: null });
  });

  it("skips the diagnostic once three topics are mastered even when the learner is still unplaced", () => {
    const now = 5_000_000_000;
    const state = createInitialState(now);
    state.diagnosticCompletedAt = null;
    state.mastery["place-value"] = masteredRecord("place-value", now);
    state.mastery["multi-digit-ops"] = masteredRecord("multi-digit-ops", now);
    state.mastery["integers-negatives"] = masteredRecord("integers-negatives", now);

    expect(pickVaultNext(state, now)).toEqual({ kind: "node", nodeId: "order-of-ops" });
  });

  it("picks the due topic with the lower retrievability", () => {
    const now = 8_000_000_000;
    const state = createInitialState(now);
    state.diagnosticCompletedAt = now;
    const weaker = masteredRecord("place-value", now, {
      lastReviewedAt: now - 8 * DAY,
      stabilityDays: 2,
      dueAt: now - DAY,
    });
    const stronger = masteredRecord("multi-digit-ops", now, {
      lastReviewedAt: now - 3 * DAY,
      stabilityDays: 10,
      dueAt: now - DAY,
    });
    state.mastery["place-value"] = weaker;
    state.mastery["multi-digit-ops"] = stronger;

    expect(retrievability(weaker, now)).toBeLessThan(retrievability(stronger, now));
    expect(retrievability(stronger, now)).toBeLessThan(0.78);
    expect(pickVaultNext(state, now)).toEqual({ kind: "node", nodeId: "place-value" });
  });

  it("treats a past dueAt as due even when retrievability is still high", () => {
    const now = 8_000_000_000;
    const state = createInitialState(now);
    state.diagnosticCompletedAt = now;
    const recent = masteredRecord("place-value", now, {
      lastReviewedAt: now,
      stabilityDays: 30,
      dueAt: now - 1_000,
    });
    state.mastery["place-value"] = recent;

    expect(retrievability(recent, now)).toBeGreaterThanOrEqual(0.78);
    expect(pickVaultNext(state, now)).toEqual({ kind: "node", nodeId: "place-value" });
  });

  it("prefers a learning frontier topic over a lower-tier available topic", () => {
    const now = 6_000_000_000;
    const state = createInitialState(now);
    state.diagnosticCompletedAt = null;
    state.mastery["place-value"] = masteredRecord("place-value", now);
    state.mastery["multi-digit-ops"] = masteredRecord("multi-digit-ops", now);
    state.mastery["factors-multiples"] = masteredRecord("factors-multiples", now);
    state.mastery["fraction-meaning"] = masteredRecord("fraction-meaning", now, {
      status: "learning",
      masteryScore: 40,
    });

    expect(pickVaultNext(state, now)).toEqual({ kind: "node", nodeId: "fraction-meaning" });
  });

  it("returns none when every topic is mastered and nothing is due", () => {
    const now = 9_000_000_000;
    const state = createInitialState(now);
    state.diagnosticCompletedAt = now;
    for (const node of KNOWLEDGE_GRAPH) {
      state.mastery[node.id] = masteredRecord(node.id, now, {
        lastReviewedAt: now,
        stabilityDays: 20,
        dueAt: now + 12 * DAY,
      });
    }

    expect(KNOWLEDGE_GRAPH).toHaveLength(59);
    expect(pickVaultNext(state, now)).toEqual({ kind: "none", nodeId: null });
  });
});

describe("freshnessLabel", () => {
  const now = 1_700_000_000_000;

  it("shows days remaining for a fresh mastered topic with a due date", () => {
    const mastery = masteredRecord("place-value", now, {
      lastReviewedAt: now,
      stabilityDays: 30,
      dueAt: now + 3 * DAY,
    });
    expect(freshnessLabel(mastery, now)).toBe("Fresh · 100% · 3d");
  });

  it("omits the day count when a fresh mastered topic has no due date", () => {
    const mastery = masteredRecord("place-value", now, {
      lastReviewedAt: now,
      stabilityDays: 30,
      dueAt: null,
    });
    expect(freshnessLabel(mastery, now)).toBe("Fresh · 100%");
  });

  it("marks a topic due when retrievability drops below 0.78", () => {
    const mastery = masteredRecord("place-value", now, {
      lastReviewedAt: now - 3 * DAY,
      stabilityDays: 10,
      dueAt: now + 10 * DAY,
    });
    const pct = Math.round(retrievability(mastery, now) * 100);
    expect(retrievability(mastery, now)).toBeLessThan(0.78);
    expect(freshnessLabel(mastery, now)).toBe(`Due · ${pct}%`);
  });

  it("marks a topic due when dueAt is now or earlier", () => {
    const mastery = masteredRecord("place-value", now, {
      lastReviewedAt: now,
      stabilityDays: 30,
      dueAt: now,
    });
    expect(freshnessLabel(mastery, now)).toBe("Due · 100%");
  });

  it("returns null for a missing or non-mastered topic", () => {
    expect(freshnessLabel(undefined, now)).toBeNull();
    const learning = masteredRecord("place-value", now, {
      status: "learning",
      masteryScore: 20,
    });
    expect(freshnessLabel(learning, now)).toBeNull();
  });
});

describe("vaultQueryMatches", () => {
  const quadratic = getNode("quadratic-formula")!;
  const place = getNode("place-value")!;
  const limits = getNode("limits-continuity")!;
  const matrix = getNode("matrix-operations")!;

  function listed(
    node: KnowledgeNode,
    query: string,
    tier: "all" | number,
    branch: "all" | KnowledgeNode["domain"],
  ): boolean {
    return (
      vaultQueryMatches(query, node, DOMAIN_LABELS[node.domain]) &&
      (tier === "all" || node.tier === tier) &&
      (branch === "all" || node.domain === branch)
    );
  }

  it("matches Quadratic Formula from a short quad query", () => {
    expect(vaultQueryMatches("quad", quadratic, DOMAIN_LABELS[quadratic.domain])).toBe(true);
    expect(vaultQueryMatches("quad", place, DOMAIN_LABELS[place.domain])).toBe(false);
  });

  it("treats a blank query as matching every topic", () => {
    for (const node of KNOWLEDGE_GRAPH) {
      expect(vaultQueryMatches("", node, DOMAIN_LABELS[node.domain])).toBe(true);
      expect(vaultQueryMatches("   ", node, DOMAIN_LABELS[node.domain])).toBe(true);
    }
  });

  it("matches a calculus topic from the Calculus domain label", () => {
    expect(limits.title.toLowerCase().includes("calculus")).toBe(false);
    expect(limits.shortTitle.toLowerCase().includes("calculus")).toBe(false);
    expect(vaultQueryMatches("calculus", limits, DOMAIN_LABELS[limits.domain])).toBe(true);
    expect(vaultQueryMatches("calculus", quadratic, DOMAIN_LABELS[quadratic.domain])).toBe(false);
    expect(vaultQueryMatches("calculus", limits, "Foundations")).toBe(false);
  });

  it("intersects query, tier, and branch, and keeps punctuation literal", () => {
    expect(listed(quadratic, "quad", 7, "algebra-2")).toBe(true);
    expect(listed(quadratic, "quad", 1, "algebra-2")).toBe(false);
    expect(listed(quadratic, "quad", 7, "foundations")).toBe(false);
    expect(listed(place, "quad", 1, "foundations")).toBe(false);
    expect(listed(place, "  ", 1, "foundations")).toBe(true);
    expect(listed(limits, "calculus", 9, "calculus")).toBe(true);
    expect(listed(limits, "calculus", 7, "calculus")).toBe(false);
    expect(listed(matrix, "matrix", 10, "matrices-linear-algebra")).toBe(true);
    expect(listed(matrix, "matrix", 7, "all")).toBe(false);
    expect(vaultQueryMatches("  QUAD  ", quadratic, DOMAIN_LABELS[quadratic.domain])).toBe(true);
    expect(vaultQueryMatches("quadratic   formula", quadratic, DOMAIN_LABELS[quadratic.domain])).toBe(true);
    expect(vaultQueryMatches("quad.", quadratic, DOMAIN_LABELS[quadratic.domain])).toBe(false);
    expect(vaultQueryMatches("limits.", limits, DOMAIN_LABELS[limits.domain])).toBe(false);
  });
});
