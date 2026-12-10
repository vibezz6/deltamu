import { describe, expect, it } from "vitest";
import { KNOWLEDGE_GRAPH } from "./graph";
import { createInitialState } from "./mastery";
import { computeOperativeProfile, levelFromTotalXp } from "./operative";
import type { DeltaMuState, NodeMastery, StudyEvent } from "./types";

const NOW = new Date(2026, 11, 10, 12, 0, 0).getTime();
const DAY = 24 * 60 * 60 * 1000;

function master(nodeId: string, now: number, stabilityDays = 2): NodeMastery {
  return {
    nodeId,
    status: "mastered",
    masteryScore: 100,
    stabilityDays,
    reps: 1,
    lapses: 0,
    lastReviewedAt: now,
    dueAt: now + 10 * DAY,
    avgResponseMs: 1000,
    updatedAt: now,
    everMastered: true,
  };
}

function withTiersThrough(maxTier: number, stabilityDays = 2): DeltaMuState {
  const state = createInitialState(NOW);
  for (const node of KNOWLEDGE_GRAPH) {
    if (node.tier <= maxTier) state.mastery[node.id] = master(node.id, NOW, stabilityDays);
  }
  return state;
}

function studyEvent(offsetDays: number, xp: number, fluency: StudyEvent["fluency"] = "fast"): StudyEvent {
  return {
    id: `ev-${offsetDays}-${xp}-${fluency}`,
    nodeId: "place-value",
    kind: "lesson",
    correct: true,
    responseMs: 900,
    fluency,
    xpEarned: xp,
    createdAt: NOW - offsetDays * DAY,
  };
}

describe("computeOperativeProfile", () => {
  it("starts a new learner at level 1, Foundations Initiate, with a 14-day orbit", () => {
    const profile = computeOperativeProfile(createInitialState(NOW), NOW);
    expect(profile.level).toBe(1);
    expect(profile.rankTitle).toBe("Foundations Initiate");
    expect(profile.totalXp).toBe(0);
    expect(profile.xpIntoLevel).toBe(0);
    expect(profile.xpForNextLevel).toBe(50);
    expect(profile.levelProgressPct).toBe(0);
    expect(profile.totalNodes).toBe(63);
    expect(profile.totalNodes).toBe(KNOWLEDGE_GRAPH.length);
    expect(profile.masteredCount).toBe(0);
    expect(profile.masteryPct).toBe(0);
    expect(profile.calculusTrackTotal).toBeGreaterThan(0);
    expect(profile.calculusTrackMastered).toBe(0);
    expect(profile.openSlipCount).toBe(0);
    expect(profile.avgRetentionPct).toBe(0);
    expect(profile.orbitPulse14d).toHaveLength(14);
    expect(profile.orbitPulse14d.every((day) => day.intensity === 0)).toBe(true);
    expect(profile.tierProgress.map((row) => row.tier)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(profile.tierProgress[0]?.state).toBe("active");
    expect(profile.tierProgress.slice(1).every((row) => row.state === "locked")).toBe(true);
    expect(profile.badges.map((badge) => badge.id)).toEqual([
      "diagnostic-calibrated",
      "foundations-cleared",
      "streak-orbit",
      "fire-steward",
      "slip-free",
      "calculus-singularity",
    ]);
    expect(profile.badges.every((badge) => badge.earned === false)).toBe(true);
    expect(profile.attributes.map((item) => item.label)).toEqual([
      "Algebraic Fluency",
      "Analytical Speed",
      "Retention Stability",
      "Geometric & Trig Insight",
      "Calculus Readiness",
    ]);
    expect(profile.attributes.every((item) => item.value >= 0 && item.value <= 100)).toBe(true);
  });

  it("derives rank, level, streak, slips, retention, and orbit intensity from real state", () => {
    const state = withTiersThrough(1);
    state.diagnosticCompletedAt = NOW;
    state.events = [0, 1, 2, 3, 4, 5, 6].map((offset) => studyEvent(offset, 10));
    state.events.push(studyEvent(0, 70));
    state.mistakeHistory = [
      {
        patternId: "column",
        nodeId: "place-value",
        diagnosis: "Read the tens digit as ones.",
        count: 2,
        lastSeenAt: NOW,
        repaired: 2,
      },
    ];
    const reinforced = state.mastery["place-value"];
    if (reinforced) reinforced.stabilityDays = 4.2;

    const profile = computeOperativeProfile(state, NOW);
    expect(profile.rankTitle).toBe("Pre-Algebra Scout");
    expect(profile.totalXp).toBe(140);
    expect(levelFromTotalXp(140)).toMatchObject({
      level: 2,
      xpIntoLevel: 90,
      xpForNextLevel: 100,
      levelProgressPct: 90,
    });
    expect(profile.level).toBe(2);
    expect(profile.xpIntoLevel).toBe(90);
    expect(profile.streakDays).toBe(7);
    expect(profile.openSlipCount).toBe(0);
    expect(profile.masteredCount).toBe(
      KNOWLEDGE_GRAPH.filter((node) => node.tier === 1).length,
    );
    expect(profile.avgRetentionPct).toBe(100);
    expect(profile.attributes.find((item) => item.label === "Analytical Speed")?.value).toBe(100);
    expect(profile.attributes.find((item) => item.label === "Retention Stability")?.value).toBe(100);

    const earned = Object.fromEntries(profile.badges.map((badge) => [badge.id, badge.earned]));
    expect(earned["diagnostic-calibrated"]).toBe(true);
    expect(earned["foundations-cleared"]).toBe(true);
    expect(earned["streak-orbit"]).toBe(true);
    expect(earned["fire-steward"]).toBe(true);
    expect(earned["slip-free"]).toBe(true);
    expect(earned["calculus-singularity"]).toBe(false);

    expect(profile.orbitPulse14d[0]?.intensity).toBe(0);
    expect(profile.orbitPulse14d[13]?.xp).toBe(80);
    expect(profile.orbitPulse14d[13]?.events).toBe(2);
    expect(profile.orbitPulse14d[13]?.intensity).toBe(3);
    expect(profile.tierProgress[0]?.state).toBe("complete");
    expect(profile.tierProgress[1]?.state).toBe("active");
  });

  it("promotes rank as higher tiers clear and counts an open slip", () => {
    expect(computeOperativeProfile(withTiersThrough(4), NOW).rankTitle).toBe("Linear Navigator");
    expect(computeOperativeProfile(withTiersThrough(5), NOW).rankTitle).toBe("Algebraic Architect");
    expect(computeOperativeProfile(withTiersThrough(7), NOW).rankTitle).toBe(
      "Precalculus Strategist",
    );
    const calculus = withTiersThrough(9, 2);
    const done = computeOperativeProfile(calculus, NOW);
    expect(done.rankTitle).toBe("Calculus Vanguard");
    expect(done.calculusTrackMastered).toBe(done.calculusTrackTotal);
    expect(done.badges.find((badge) => badge.id === "calculus-singularity")?.earned).toBe(true);
    expect(done.attributes.find((item) => item.label === "Calculus Readiness")?.value).toBe(100);

    const slipped = createInitialState(NOW);
    slipped.events = [studyEvent(0, 10)];
    slipped.mistakeHistory = [
      {
        patternId: "column",
        nodeId: "place-value",
        diagnosis: "Read the tens digit as ones.",
        count: 1,
        lastSeenAt: NOW,
      },
    ];
    const open = computeOperativeProfile(slipped, NOW);
    expect(open.openSlipCount).toBe(1);
    expect(open.badges.find((badge) => badge.id === "slip-free")?.earned).toBe(false);
  });

  it("uses UTC day keys and an empty orbit when the clock is still zero", () => {
    const utcNoon = Date.UTC(2026, 11, 10, 12, 0, 0);
    const profile = computeOperativeProfile(createInitialState(utcNoon), utcNoon);
    expect(profile.orbitPulse14d).toHaveLength(14);
    expect(profile.orbitPulse14d[13]).toMatchObject({
      dateKey: "2026-12-10",
      label: "Thu",
    });
    expect(profile.orbitPulse14d[0]?.dateKey).toBe("2026-11-27");

    const pending = computeOperativeProfile(createInitialState(0), 0);
    expect(pending.orbitPulse14d).toHaveLength(14);
    expect(
      pending.orbitPulse14d.every(
        (day) => day.dateKey === "" && day.label === "" && day.xp === 0 && day.intensity === 0,
      ),
    ).toBe(true);
    expect(pending.level).toBe(1);
    expect(pending.dueReviewCount).toBe(0);
  });

  it("marks a partially mastered later tier active without unlocking empty tiers behind it", () => {
    const state = createInitialState(NOW);
    const tierFive = KNOWLEDGE_GRAPH.filter((node) => node.tier === 5);
    for (const node of tierFive) state.mastery[node.id] = master(node.id, NOW);
    const profile = computeOperativeProfile(state, NOW);
    expect(profile.tierProgress.find((row) => row.tier === 1)?.state).toBe("active");
    expect(profile.tierProgress.find((row) => row.tier === 2)?.state).toBe("locked");
    expect(profile.tierProgress.find((row) => row.tier === 5)?.state).toBe("complete");
    expect(profile.rankTitle).toBe("Algebraic Architect");
  });
});
