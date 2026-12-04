import { describe, expect, it } from "vitest";
import { createInitialState, recordAttempt } from "./mastery";
import {
  exportDeltaMuBackupJson,
  mergeDeltaMuStates,
  parseDeltaMuBackupJson,
} from "./storage";

describe("DeltaMu Storage & Backup", () => {
  it("exports and parses a backup round-trip cleanly", () => {
    let state = createInitialState(1000);
    state = recordAttempt(state, "place-value", {
      correct: true,
      responseMs: 8000,
      kind: "lesson",
      now: 2000,
    }).state;

    const json = exportDeltaMuBackupJson(state);
    const parsed = parseDeltaMuBackupJson(JSON.parse(json));
    expect(parsed).not.toBeNull();
    expect(parsed?.mastery["place-value"]?.masteryScore).toBe(25);
    expect(parsed?.events).toHaveLength(1);
  });

  it("rejects invalid or non-DeltaMu backup payloads", () => {
    expect(parseDeltaMuBackupJson(null)).toBeNull();
    expect(parseDeltaMuBackupJson({ version: 2, mastery: {} })).toBeNull();
    expect(parseDeltaMuBackupJson({ version: 1, mastery: { bad: { foo: 1 } } })).toBeNull();
  });

  it("merges local and remote states keeping newest node updates and unioning events", () => {
    const local = recordAttempt(createInitialState(1000), "place-value", {
      correct: true,
      responseMs: 8000,
      kind: "lesson",
      now: 2000,
    }).state;
    const remote = recordAttempt(createInitialState(1000), "integers-negatives", {
      correct: true,
      responseMs: 9000,
      kind: "lesson",
      now: 3000,
    }).state;

    const merged = mergeDeltaMuStates(local, remote);
    expect(merged.mastery["place-value"]).toBeDefined();
    expect(merged.mastery["integers-negatives"]).toBeDefined();
    expect(merged.events).toHaveLength(2);
  });

  it("sanitizes unknown nodeIds, clamps spoofed XP, and caps events at 500", () => {
    const manyEvents = Array.from({ length: 550 }, (_, idx) => ({
      id: `ev-${idx}`,
      nodeId: idx === 0 ? "fake-node" : "place-value",
      kind: "lesson",
      correct: true,
      responseMs: 2000,
      fluency: "fast",
      xpEarned: 999999,
      createdAt: 1000 + idx,
    }));

    const payload = {
      version: 1,
      dailyGoalXp: 50,
      diagnosticCompletedAt: null,
      mastery: {
        "place-value": {
          nodeId: "place-value",
          status: "mastered",
          masteryScore: 250,
          stabilityDays: 9999,
          reps: 4,
          lapses: 0,
          lastReviewedAt: 1000,
          dueAt: 2000,
          avgResponseMs: 1200,
          updatedAt: 2000,
        },
        "unknown-injected-node": {
          nodeId: "unknown-injected-node",
          status: "mastered",
          masteryScore: 100,
          stabilityDays: 5,
          reps: 1,
          lapses: 0,
          lastReviewedAt: 1000,
          dueAt: 2000,
          avgResponseMs: 1200,
          updatedAt: 2000,
        },
      },
      events: manyEvents,
      updatedAt: 5000,
    };

    const parsed = parseDeltaMuBackupJson(payload);
    expect(parsed).not.toBeNull();
    expect(parsed?.mastery["unknown-injected-node"]).toBeUndefined();
    expect(parsed?.mastery["place-value"]?.masteryScore).toBe(100);
    expect(parsed?.mastery["place-value"]?.stabilityDays).toBe(365);
    expect(parsed?.events.length).toBeLessThanOrEqual(500);
    expect(parsed?.events.every((e) => e.nodeId !== "fake-node")).toBe(true);
    expect(parsed?.events[0]?.xpEarned).toBe(60);
  });
});
