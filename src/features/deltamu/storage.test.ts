import { describe, expect, it } from "vitest";
import { createInitialState, recordAttempt } from "./mastery";
import {
  activeMistakeSlips,
  composeDeltaMuCloudState,
  decrementMistakeSlip,
  exportDeltaMuBackupJson,
  listSlipRepairTargets,
  mergeDeltaMuStates,
  mistakeHistoryNeedsUpload,
  parseDeltaMuBackupJson,
  recordMistakeSlip,
  sanitizeMistakeHistory,
} from "./storage";
import type { MistakeSlip, NodeMastery, StudyEvent } from "./types";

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
    expect(parsed?.mistakeHistory).toEqual([]);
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
    expect(parsed?.mistakeHistory).toEqual([]);
  });
});

function slip(overrides: Partial<MistakeSlip> = {}): MistakeSlip {
  return {
    patternId: "tens-ones",
    nodeId: "place-value",
    diagnosis: "The tens digit was read as ones.",
    count: 1,
    lastSeenAt: 1000,
    ...overrides,
  };
}

function mastery(
  nodeId: string,
  status: NodeMastery["status"],
  updatedAt: number,
): NodeMastery {
  return {
    nodeId,
    status,
    masteryScore: status === "mastered" ? 100 : 40,
    stabilityDays: 4,
    reps: 2,
    lapses: 0,
    lastReviewedAt: updatedAt,
    dueAt: updatedAt + 1000,
    avgResponseMs: 1200,
    updatedAt,
    everMastered: status === "mastered",
  };
}

function studyEvent(id: string, createdAt: number): StudyEvent {
  return {
    id,
    nodeId: "place-value",
    kind: "lesson",
    correct: true,
    responseMs: 1000,
    fluency: "fast",
    xpEarned: 4,
    createdAt,
  };
}

describe("mistake history", () => {
  it("keeps version 1 backups that omit mistakeHistory", () => {
    const parsed = parseDeltaMuBackupJson({
      version: 1,
      dailyGoalXp: 40,
      diagnosticCompletedAt: null,
      mastery: {},
      events: [],
      updatedAt: 1000,
    });
    expect(parsed?.version).toBe(1);
    expect(parsed?.mistakeHistory).toEqual([]);
  });

  it("sanitizes, dedupes, and sorts slips", () => {
    const sanitized = sanitizeMistakeHistory([
      slip({ patternId: "low", count: 1, lastSeenAt: 5000 }),
      slip({ patternId: "high", count: 4, lastSeenAt: 1000 }),
      slip({ patternId: "high", count: 2, lastSeenAt: 4000, diagnosis: "Newer note." }),
      slip({ nodeId: "not-a-node" }),
      slip({ patternId: "   " }),
      slip({ patternId: "x".repeat(81) }),
      slip({ diagnosis: "x".repeat(281) }),
      slip({ count: Number.NaN }),
      slip({ lastSeenAt: 0 }),
      {
        patternId: "kept",
        nodeId: "place-value",
        diagnosis: "  Trim me.  ",
        count: 150,
        lastSeenAt: 20,
      },
    ]);

    expect(sanitized.map((item) => item.patternId)).toEqual(["kept", "high", "low"]);
    expect(sanitized[0]).toMatchObject({
      count: 99,
      diagnosis: "Trim me.",
      lastSeenAt: 20,
    });
    expect(sanitized[1]).toMatchObject({
      count: 4,
      lastSeenAt: 4000,
      diagnosis: "Newer note.",
    });
  });

  it("caps remembered slips at 24", () => {
    const sanitized = sanitizeMistakeHistory(
      Array.from({ length: 30 }, (_, index) =>
        slip({
          patternId: `pattern-${index}`,
          count: index + 1,
          lastSeenAt: 1000 + index,
        }),
      ),
    );
    expect(sanitized).toHaveLength(24);
    expect(sanitized[0]?.patternId).toBe("pattern-29");
    expect(sanitized[23]?.patternId).toBe("pattern-6");
  });

  it("records a repeated slip and ignores an unknown node", () => {
    const first = recordMistakeSlip(createInitialState(1000), {
      patternId: "tens-ones",
      nodeId: "place-value",
      diagnosis: "The tens digit was read as ones.",
      lastSeenAt: 2000,
    });
    const second = recordMistakeSlip(first, {
      patternId: "tens-ones",
      nodeId: "place-value",
      diagnosis: "The tens digit was read as ones.",
      lastSeenAt: 3000,
    });
    expect(second.mistakeHistory).toEqual([
      slip({ count: 2, lastSeenAt: 3000 }),
    ]);
    expect(second.updatedAt).toBe(3000);

    const ignored = recordMistakeSlip(second, {
      patternId: "nope",
      nodeId: "missing-node",
      diagnosis: "Nope.",
      lastSeenAt: 4000,
    });
    expect(ignored).toBe(second);
  });

  it("unions slips by max count and max lastSeenAt", () => {
    const local = {
      ...createInitialState(1000),
      updatedAt: 4000,
      mastery: { "place-value": mastery("place-value", "learning", 4000) },
      mistakeHistory: [slip({ count: 2, lastSeenAt: 1000, diagnosis: "Older." })],
    };
    const remote = {
      ...createInitialState(1000),
      updatedAt: 5000,
      mastery: {},
      mistakeHistory: [
        slip({ count: 1, lastSeenAt: 4500, diagnosis: "Newer note." }),
        slip({
          patternId: "sign",
          nodeId: "integers-negatives",
          diagnosis: "The sign flipped.",
          count: 4,
          lastSeenAt: 3000,
        }),
      ],
    };
    const merged = mergeDeltaMuStates(local, remote);
    expect(merged.mistakeHistory.map((item) => item.patternId)).toEqual(["sign", "tens-ones"]);
    expect(merged.mistakeHistory[1]).toMatchObject({
      count: 2,
      lastSeenAt: 4500,
      diagnosis: "Newer note.",
    });
  });

  it("round-trips repaired and omits a zero repair", () => {
    const state = {
      ...createInitialState(1000),
      mistakeHistory: [slip({ count: 4, repaired: 2, lastSeenAt: 3000 })],
      updatedAt: 3000,
    };
    const parsed = parseDeltaMuBackupJson(JSON.parse(exportDeltaMuBackupJson(state)));
    expect(parsed?.version).toBe(1);
    expect(parsed?.mistakeHistory).toEqual([
      slip({ count: 4, repaired: 2, lastSeenAt: 3000 }),
    ]);
    expect(Object.keys(parsed ?? {})).not.toContain("repaired");

    const zero = sanitizeMistakeHistory([slip({ count: 3, repaired: 0 })]);
    expect(zero[0]).not.toHaveProperty("repaired");
    expect(zero[0]?.count).toBe(3);

    const clamped = sanitizeMistakeHistory([
      slip({ count: 2, repaired: 9.2 }),
      slip({ patternId: "neg", count: 2, repaired: -3 }),
    ]);
    expect(clamped.find((item) => item.patternId === "tens-ones")).toMatchObject({
      count: 2,
      repaired: 2,
    });
    expect(clamped.find((item) => item.patternId === "neg")).not.toHaveProperty("repaired");
  });

  it("sorts by active count, then raw count, then lastSeenAt", () => {
    const sanitized = sanitizeMistakeHistory([
      slip({ patternId: "repaired-heavy", count: 8, repaired: 7, lastSeenAt: 5000 }),
      slip({ patternId: "active", count: 2, lastSeenAt: 1000 }),
      slip({ patternId: "also-active", count: 2, lastSeenAt: 2000 }),
      slip({ patternId: "raw", count: 5, repaired: 3, lastSeenAt: 1000 }),
      slip({ patternId: "small", count: 2, lastSeenAt: 9000 }),
    ]);
    expect(sanitized.map((item) => item.patternId)).toEqual([
      "raw",
      "small",
      "also-active",
      "active",
      "repaired-heavy",
    ]);
  });

  it("keeps a new active slip when 24 repaired rows would otherwise fill the cap", () => {
    const sanitized = sanitizeMistakeHistory([
      ...Array.from({ length: 24 }, (_, index) =>
        slip({
          patternId: `old-${index}`,
          count: 5,
          repaired: 5,
          lastSeenAt: 1000 + index,
        }),
      ),
      slip({ patternId: "fresh", count: 1, lastSeenAt: 50 }),
    ]);
    expect(sanitized).toHaveLength(24);
    expect(sanitized.some((item) => item.patternId === "fresh")).toBe(true);
    expect(sanitized.some((item) => item.patternId === "old-0")).toBe(false);
    expect(sanitized.filter((item) => (item.repaired ?? 0) >= item.count)).toHaveLength(23);
  });

  it("pays one repair, ignores an unknown node, and reactivates on the next miss", () => {
    const once = recordMistakeSlip(createInitialState(1000), {
      patternId: "tens-ones",
      nodeId: "place-value",
      diagnosis: "The tens digit was read as ones.",
      lastSeenAt: 2000,
    });
    const twice = recordMistakeSlip(once, {
      patternId: "tens-ones",
      nodeId: "place-value",
      diagnosis: "The tens digit was read as ones.",
      lastSeenAt: 3000,
    });
    const half = decrementMistakeSlip(twice, "place-value", 4000);
    expect(half).not.toBe(twice);
    expect(half.mastery).toBe(twice.mastery);
    expect(half.events).toBe(twice.events);
    expect(half.updatedAt).toBe(4000);
    expect(half.mistakeHistory).toEqual([slip({ count: 2, lastSeenAt: 3000, repaired: 1 })]);
    expect(activeMistakeSlips(half)).toHaveLength(1);
    expect(activeMistakeSlips(half)[0]?.count).toBe(2);

    const cleared = decrementMistakeSlip(half, "place-value", 5000);
    expect(cleared.mistakeHistory).toEqual([
      slip({ count: 2, lastSeenAt: 3000, repaired: 2 }),
    ]);
    expect(activeMistakeSlips(cleared)).toEqual([]);
    expect(decrementMistakeSlip(cleared, "place-value", 5500)).toBe(cleared);
    expect(decrementMistakeSlip(twice, "missing-node", 6000)).toBe(twice);

    const empty = createInitialState(1000);
    expect(decrementMistakeSlip(empty, "place-value", 1000)).toBe(empty);

    const reopened = recordMistakeSlip(cleared, {
      patternId: "tens-ones",
      nodeId: "place-value",
      diagnosis: "The tens digit was read as ones.",
      lastSeenAt: 7000,
    });
    expect(reopened.mistakeHistory[0]).toMatchObject({
      count: 3,
      repaired: 2,
      lastSeenAt: 7000,
    });
    expect(activeMistakeSlips(reopened)).toHaveLength(1);
    expect(
      (reopened.mistakeHistory[0]?.count ?? 0) - (reopened.mistakeHistory[0]?.repaired ?? 0),
    ).toBe(1);
  });

  it("picks one active pattern per node and caps the repair queue", () => {
    const nodeIds = [
      "place-value",
      "multi-digit-ops",
      "order-of-ops",
      "factors-multiples",
      "integers-negatives",
      "fraction-meaning",
      "fraction-add-sub",
    ];
    const history = [
      slip({
        patternId: "b-pattern",
        nodeId: "place-value",
        count: 3,
        repaired: 1,
        lastSeenAt: 1000,
      }),
      slip({
        patternId: "a-pattern",
        nodeId: "place-value",
        count: 2,
        lastSeenAt: 5000,
      }),
      slip({
        patternId: "zeta",
        nodeId: "multi-digit-ops",
        count: 2,
        lastSeenAt: 3000,
      }),
      slip({
        patternId: "alpha",
        nodeId: "multi-digit-ops",
        count: 2,
        lastSeenAt: 3000,
      }),
      slip({
        patternId: "gone",
        nodeId: "order-of-ops",
        count: 4,
        repaired: 4,
        lastSeenAt: 9000,
      }),
      ...nodeIds.slice(2).map((nodeId, index) =>
        slip({
          patternId: "p",
          nodeId,
          count: 1,
          lastSeenAt: 2000 + index,
          diagnosis: "A repeated slip.",
        }),
      ),
    ];
    const state = { ...createInitialState(1000), mistakeHistory: sanitizeMistakeHistory(history) };
    const targets = listSlipRepairTargets(state);
    expect(targets.map((item) => item.nodeId)).toEqual([
      "place-value",
      "multi-digit-ops",
      "fraction-add-sub",
      "fraction-meaning",
      "integers-negatives",
      "factors-multiples",
    ]);
    expect(targets[0]).toMatchObject({ patternId: "a-pattern", nodeId: "place-value" });
    expect(targets[1]).toMatchObject({ patternId: "alpha", nodeId: "multi-digit-ops" });
    expect(targets.some((item) => item.nodeId === "order-of-ops")).toBe(false);
    expect(listSlipRepairTargets(state, 1)).toEqual([targets[0]]);

    const queued = listSlipRepairTargets({
      ...createInitialState(1000),
      mistakeHistory: nodeIds.map((nodeId, index) =>
        slip({
          patternId: "p",
          nodeId,
          count: 1,
          lastSeenAt: 1000 + index,
          diagnosis: "A repeated slip.",
        }),
      ),
    });
    expect(queued).toHaveLength(6);
    expect(queued.map((item) => item.nodeId)).toEqual([...nodeIds].reverse().slice(0, 6));
  });

  it("unions repaired by max count and max repaired", () => {
    const local = {
      ...createInitialState(1000),
      updatedAt: 4000,
      mastery: { "place-value": mastery("place-value", "learning", 4000) },
      mistakeHistory: [
        slip({ count: 2, repaired: 1, lastSeenAt: 1000, diagnosis: "Older." }),
      ],
    };
    const remote = {
      ...createInitialState(1000),
      updatedAt: 5000,
      mastery: {},
      mistakeHistory: [slip({ count: 4, lastSeenAt: 4500, diagnosis: "Newer note." })],
    };
    expect(mergeDeltaMuStates(local, remote).mistakeHistory[0]).toMatchObject({
      count: 4,
      repaired: 1,
      lastSeenAt: 4500,
      diagnosis: "Newer note.",
    });

    const otherWay = mergeDeltaMuStates(
      {
        ...local,
        mistakeHistory: [slip({ count: 5, lastSeenAt: 1000, diagnosis: "Local." })],
      },
      {
        ...remote,
        mistakeHistory: [
          slip({ count: 3, repaired: 2, lastSeenAt: 800, diagnosis: "Remote." }),
        ],
      },
    );
    expect(otherWay.mistakeHistory[0]).toMatchObject({
      count: 5,
      repaired: 2,
      lastSeenAt: 1000,
      diagnosis: "Local.",
    });
  });

  it("asks to upload when repaired moved forward", () => {
    const remote = [slip({ count: 2, lastSeenAt: 1000 })];
    const repaired = [slip({ count: 2, lastSeenAt: 1000, repaired: 1 })];
    expect(mistakeHistoryNeedsUpload(repaired, remote)).toBe(true);
    expect(mistakeHistoryNeedsUpload(remote, repaired)).toBe(false);
    expect(mistakeHistoryNeedsUpload(remote, remote)).toBe(false);
    expect(mistakeHistoryNeedsUpload(repaired, repaired)).toBe(false);
    expect(mistakeHistoryNeedsUpload([slip({ count: 3, lastSeenAt: 1000 })], remote)).toBe(true);
    expect(mistakeHistoryNeedsUpload([slip({ count: 2, lastSeenAt: 2000 })], remote)).toBe(true);
  });
});

describe("dailyGoalXp sync preference", () => {
  it("adopts the remote goal when the local vault has no progress", () => {
    const local = { ...createInitialState(9000), dailyGoalXp: 80 };
    const remote = { ...createInitialState(1000), dailyGoalXp: 20, mastery: {} };
    expect(mergeDeltaMuStates(local, remote).dailyGoalXp).toBe(20);
  });

  it("keeps a newer lower goal and a newer higher goal", () => {
    const base = recordAttempt(createInitialState(1000), "place-value", {
      correct: true,
      responseMs: 8000,
      kind: "lesson",
      now: 2000,
    }).state;
    const other = recordAttempt(createInitialState(1000), "integers-negatives", {
      correct: true,
      responseMs: 8000,
      kind: "lesson",
      now: 3000,
    }).state;

    const lowered = mergeDeltaMuStates(
      { ...base, dailyGoalXp: 90, updatedAt: 2000 },
      { ...other, dailyGoalXp: 25, updatedAt: 8000 },
    );
    expect(lowered.dailyGoalXp).toBe(25);

    const raised = mergeDeltaMuStates(
      { ...base, dailyGoalXp: 25, updatedAt: 8000 },
      { ...other, dailyGoalXp: 90, updatedAt: 2000 },
    );
    expect(raised.dailyGoalXp).toBe(25);
  });

  it("falls back to the higher goal when timestamps match or a goal is missing", () => {
    const base = recordAttempt(createInitialState(1000), "place-value", {
      correct: true,
      responseMs: 8000,
      kind: "lesson",
      now: 2000,
    }).state;
    const other = recordAttempt(createInitialState(1000), "integers-negatives", {
      correct: true,
      responseMs: 8000,
      kind: "lesson",
      now: 3000,
    }).state;
    expect(
      mergeDeltaMuStates(
        { ...base, dailyGoalXp: 20, updatedAt: 5000 },
        { ...other, dailyGoalXp: 70, updatedAt: 5000 },
      ).dailyGoalXp,
    ).toBe(70);
    expect(
      mergeDeltaMuStates(
        { ...base, dailyGoalXp: 40, updatedAt: 5000 },
        { ...other, updatedAt: 5000, dailyGoalXp: undefined } as Partial<
          ReturnType<typeof createInitialState>
        >,
      ).dailyGoalXp,
    ).toBe(50);
  });
});

describe("composeDeltaMuCloudState", () => {
  it("returns the snapshot alone when dm tables are missing or empty", () => {
    const snapshot = {
      ...createInitialState(1000),
      dailyGoalXp: 80,
      diagnosticCompletedAt: 1111,
      mistakeHistory: [slip()],
    };
    expect(composeDeltaMuCloudState(snapshot, null)).toBe(snapshot);
    expect(composeDeltaMuCloudState(snapshot, { mastery: {}, events: [] })).toBe(snapshot);
    expect(composeDeltaMuCloudState(null, { mastery: {}, events: [] })).toBeNull();
    expect(composeDeltaMuCloudState(null, null)).toBeNull();
  });

  it("overlays live rows without inventing a diagnostic time or dropping snapshot preferences", () => {
    const snapshot = {
      ...createInitialState(1500),
      dailyGoalXp: 80,
      diagnosticCompletedAt: 1111,
      mistakeHistory: [slip({ count: 2 })],
      mastery: { "place-value": mastery("place-value", "mastered", 1500) },
      events: [studyEvent("ev-snap", 1500)],
      updatedAt: 1500,
    };
    const composed = composeDeltaMuCloudState(snapshot, {
      mastery: { "place-value": { ...mastery("place-value", "learning", 4000), everMastered: false } },
      events: [studyEvent("ev-live", 5000)],
    });
    expect(composed?.dailyGoalXp).toBe(80);
    expect(composed?.diagnosticCompletedAt).toBe(1111);
    expect(composed?.mistakeHistory).toEqual(snapshot.mistakeHistory);
    expect(composed?.mastery["place-value"]?.status).toBe("learning");
    expect(composed?.mastery["place-value"]?.everMastered).toBe(true);
    expect(composed?.events.map((event) => event.id)).toEqual(["ev-live", "ev-snap"]);
    expect(composed?.updatedAt).toBe(5000);
  });

  it("starts from a clean shell when live rows exist and the snapshot does not", () => {
    const composed = composeDeltaMuCloudState(null, {
      mastery: { "place-value": mastery("place-value", "learning", 4000) },
      events: [studyEvent("ev-live", 5000)],
    });
    expect(composed).toMatchObject({
      version: 1,
      dailyGoalXp: 50,
      diagnosticCompletedAt: null,
      mistakeHistory: [],
    });
    expect(composed?.diagnosticCompletedAt).toBeNull();
    expect(composed?.updatedAt).toBe(5000);
  });
});
